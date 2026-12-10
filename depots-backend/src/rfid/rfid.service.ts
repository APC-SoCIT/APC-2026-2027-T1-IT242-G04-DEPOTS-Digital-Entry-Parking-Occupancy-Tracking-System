import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { MqttService } from '../mqtt/mqtt.service';
import { computeSlotSummary } from '../slots/slot-utils';
import { writeAudit } from '../audit/audit.util';

// parking_logs.status only allows 'active' or 'completed'
const GATE_ID = 'GATE-1';
const LOG_STATUS_INSIDE = 'active';

type AdmitResult =
  | { parkingFull: true }
  | { parkingFull: false; slot_label: string };

@Injectable()
export class RfidService {
  private readonly logger = new Logger(RfidService.name);

  constructor(
    private supabaseService: SupabaseService,
    private mqttService: MqttService,
  ) {}

  async getUnassignedVehicles() {
    const supabase = this.supabaseService.getClient();

    const { data: activeCards, error: cardError } = await supabase
      .from('rfid_cards')
      .select('vehicle_id')
      .eq('status', 'active')
      .not('vehicle_id', 'is', null);

    if (cardError) throw new BadRequestException(cardError.message);

    const boundVehicleIds = (activeCards || [])
      .map((row: any) => row.vehicle_id)
      .filter(Boolean);

    let query = supabase
      .from('vehicles')
      .select(`
        id,
        plate_number,
        vehicle_type,
        user_id,
        user:system_users!vehicles_user_id_fkey (
          full_name,
          apc_id
        )
      `)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (boundVehicleIds.length > 0) {
      query = query.not('id', 'in', `(${boundVehicleIds.join(',')})`);
    }

    const { data, error } = await query;
    if (error) throw new BadRequestException(error.message);

    return data || [];
  }

  async bindVehicleCard(vehicleId: string, cardUid: string) {
    const uid = (cardUid || '').toString().trim();
    if (!vehicleId || !uid) {
      throw new BadRequestException('Vehicle ID and card UID are required.');
    }

    const supabase = this.supabaseService.getClient();

    const { data: vehicle, error: vehicleError } = await supabase
      .from('vehicles')
      .select('id, user_id, status')
      .eq('id', vehicleId)
      .maybeSingle();

    if (vehicleError) throw new BadRequestException(vehicleError.message);
    if (!vehicle) throw new BadRequestException('Vehicle not found.');
    if (vehicle.status !== 'approved') {
      throw new BadRequestException('Only approved vehicles can be bound to an RFID card.');
    }

    const { data: existingCard, error: checkError } = await supabase
      .from('rfid_cards')
      .select('id, status')
      .eq('card_uid', uid)
      .maybeSingle();

    if (checkError) throw new BadRequestException(checkError.message);
    if (existingCard && existingCard.status === 'active') {
      throw new BadRequestException('This RFID card is already active.');
    }

    const { data, error } = await supabase
      .from('rfid_cards')
      .insert({
        card_uid: uid,
        user_id: vehicle.user_id,
        vehicle_id: vehicle.id,
        status: 'active',
        issued_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);

    return { message: 'RFID card successfully bound to vehicle.', card: data };
  }

  async bindCard(userId: string, cardUid: string) {
    const supabase = this.supabaseService.getClient();

    const { data: existingCard, error: checkError } = await supabase
      .from('rfid_cards')
      .select('id, status')
      .eq('card_uid', cardUid)
      .maybeSingle();

    if (checkError) throw new BadRequestException(checkError.message);
    if (existingCard && existingCard.status === 'active') {
      throw new BadRequestException('This RFID card is already bound to an active user.');
    }

    const { data, error } = await supabase
      .from('rfid_cards')
      .insert({
        card_uid: cardUid,
        user_id: userId,
        status: 'active',
        issued_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);

    return { message: 'RFID card successfully bound.', card: data };
  }

  async processGateTap(cardUid: string) {
    const uid = (cardUid || '').toString().trim();
    if (!uid || uid.length > 64) {
      throw new BadRequestException('A valid card UID is required.');
    }

    const supabase = this.supabaseService.getClient();

    // 1. Registered user card (newest row first, in case a card was re-bound)
    const { data: cards, error } = await supabase
      .from('rfid_cards')
      .select(`
        status,
        user_id,
        vehicle_id,
        system_users (
          full_name,
          apc_id,
          user_type,
          status
        )
      `)
      .eq('card_uid', uid)
      .order('issued_at', { ascending: false })
      .limit(1);

    if (error) throw new BadRequestException(error.message);
    if (cards && cards.length > 0) {
      return this.tapRegisteredUser(supabase, uid, cards[0]);
    }

    // 2. Visitor temporary card
    const { data: visitors, error: visitorError } = await supabase
      .from('visitors')
      .select('id, name, plate_number, purpose, exit_time, card_returned')
      .eq('temp_card_uid', uid)
      .order('entry_time', { ascending: false })
      .limit(1);

    if (visitorError) throw new BadRequestException(visitorError.message);
    if (visitors && visitors.length > 0) {
      return this.tapVisitor(supabase, uid, visitors[0]);
    }

    throw new BadRequestException('Unregistered RFID Card.');
  }

  private async tapRegisteredUser(supabase: any, uid: string, card: any) {
    if (card.status !== 'active') throw new BadRequestException('Card is inactive.');

    const user = card.system_users as any;
    if (!user) throw new BadRequestException('User record not found.');

    // Deactivated or unapproved accounts cannot enter
    if (user.status === 'inactive') {
      throw new BadRequestException('This account has been deactivated. Access denied.');
    }
    if (user.status !== 'approved') {
      throw new BadRequestException('This account is not active. Access denied.');
    }

    // Find the user's approved vehicle
    let vehicle: any = null;

    if (card.vehicle_id) {
      const { data } = await supabase
        .from('vehicles')
        .select('id, plate_number, vehicle_type')
        .eq('id', card.vehicle_id)
        .eq('status', 'approved')
        .maybeSingle();
      vehicle = data;
    }

    if (!vehicle) {
      const { data } = await supabase
        .from('vehicles')
        .select('id, plate_number, vehicle_type')
        .eq('user_id', card.user_id)
        .eq('status', 'approved')
        .order('created_at', { ascending: true })
        .limit(1);
      vehicle = data && data.length > 0 ? data[0] : null;
    }

    // Block a second entry while this user is still inside
    const { data: openLogs } = await supabase
      .from('parking_logs')
      .select('id')
      .eq('user_id', card.user_id)
      .is('exit_time', null)
      .limit(1);

    if (openLogs && openLogs.length > 0) {
      throw new BadRequestException(
        'This card is already inside the parking area. Record an exit first.',
      );
    }

    const result = await this.admit(supabase, {
      userId: card.user_id,
      vehicleId: vehicle ? vehicle.id : null,
      visitorId: null,
      cardUid: uid,
      who: { apc_id: user.apc_id },
    });

    if (result.parkingFull) {
      return {
        valid: false,
        parking_full: true,
        message: 'PARKING FULL. Entry is blocked.',
      };
    }

    return {
      valid: true,
      user: {
        full_name: user.full_name,
        apc_id: user.apc_id,
        role: user.user_type,
        plate_number: vehicle ? vehicle.plate_number : 'No Vehicle',
        vehicle_type: vehicle ? vehicle.vehicle_type : 'N/A',
        slot_label: result.slot_label,
        is_visitor: false,
      },
    };
  }

  private async tapVisitor(supabase: any, uid: string, visitor: any) {
    if (visitor.card_returned) {
      throw new BadRequestException(
        'This visitor card was already returned and is no longer valid.',
      );
    }
    if (visitor.exit_time) {
      throw new BadRequestException(
        'This visitor has already exited. Please return the temporary card.',
      );
    }

    const { data: openLogs } = await supabase
      .from('parking_logs')
      .select('id')
      .eq('visitor_id', visitor.id)
      .is('exit_time', null)
      .limit(1);

    if (openLogs && openLogs.length > 0) {
      throw new BadRequestException(
        'This visitor card is already inside the parking area. Record an exit first.',
      );
    }

    const result = await this.admit(supabase, {
      userId: null,
      vehicleId: null,
      visitorId: visitor.id,
      cardUid: uid,
      who: { visitor_name: visitor.name },
    });

    if (result.parkingFull) {
      return {
        valid: false,
        parking_full: true,
        message: 'PARKING FULL. Entry is blocked.',
      };
    }

    return {
      valid: true,
      user: {
        full_name: visitor.name,
        apc_id: 'VISITOR',
        role: 'visitor',
        plate_number: visitor.plate_number,
        vehicle_type: 'N/A',
        slot_label: result.slot_label,
        is_visitor: true,
        purpose: visitor.purpose,
      },
    };
  }

  // Shared by registered users and visitors: capacity check, slot assignment, entry log, MQTT publish
  private async admit(
    supabase: any,
    ctx: {
      userId: string | null;
      vehicleId: string | null;
      visitorId: string | null;
      cardUid: string;
      who: Record<string, any>;
    },
  ): Promise<AdmitResult> {
    const { data: slots, error: slotsError } = await supabase
      .from('parking_slots')
      .select('id, slot_label, status, is_unavailable');

    if (slotsError) throw new BadRequestException(slotsError.message);

    const summary = computeSlotSummary(slots || []);

    if (summary.available <= 0) {
      await writeAudit(supabase, {
        action: 'PARKING_FULL_BLOCKED',
        actor_id: null,
        target_type: 'rfid_card',
        target_id: ctx.cardUid,
        details: {
          user_id: ctx.userId,
          visitor_id: ctx.visitorId,
          gate_id: GATE_ID,
          summary,
          ...ctx.who,
        },
      });

      return { parkingFull: true };
    }

    // Take the first free slot (conditional update protects against two taps at once)
    const candidates = (slots || [])
      .filter((s: any) => !s.is_unavailable && s.status === 'free')
      .sort((a: any, b: any) => String(a.slot_label).localeCompare(String(b.slot_label)));

    let assigned: any = null;
    for (const candidate of candidates.slice(0, 5)) {
      const { data: taken } = await supabase
        .from('parking_slots')
        .update({ status: 'occupied', updated_at: new Date().toISOString() })
        .eq('id', candidate.id)
        .eq('status', 'free')
        .eq('is_unavailable', false)
        .select('id, slot_label')
        .maybeSingle();

      if (taken) {
        assigned = taken;
        break;
      }
    }

    if (!assigned) {
      throw new BadRequestException('No free slot could be assigned. Please try again.');
    }

    const { error: logError } = await supabase.from('parking_logs').insert({
      user_id: ctx.userId,
      vehicle_id: ctx.vehicleId,
      visitor_id: ctx.visitorId,
      slot_id: assigned.id,
      entry_time: new Date().toISOString(),
      status: LOG_STATUS_INSIDE,
      gate_id: GATE_ID,
    });

    if (logError) {
      // Undo the slot assignment so it does not stay occupied
      await supabase
        .from('parking_slots')
        .update({ status: 'free', updated_at: new Date().toISOString() })
        .eq('id', assigned.id);
      throw new BadRequestException(logError.message);
    }

    try {
      this.mqttService.publishFeed('depots-entry-gate', {
        gate_id: GATE_ID,
        slot_label: assigned.slot_label,
        action: 'GRANTED',
      });
      this.mqttService.publishFeed('depots-slot-status', {
        slot_label: assigned.slot_label,
        status: 'occupied',
      });
    } catch (err: any) {
      this.logger.warn(
        `Entry admitted, but MQTT publish failed: ${err?.message || err}`,
      );
    }

    return { parkingFull: false, slot_label: assigned.slot_label };
  }
}