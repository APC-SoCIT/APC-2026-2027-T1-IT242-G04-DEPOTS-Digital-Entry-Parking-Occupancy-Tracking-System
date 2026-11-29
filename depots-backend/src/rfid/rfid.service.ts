import { Injectable, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { computeSlotSummary } from '../slots/slot-utils';
import { writeAudit } from '../audit/audit.util';

// parking_logs.status only allows 'active' or 'completed'
const GATE_ID = 'GATE-1';
const LOG_STATUS_INSIDE = 'active';

@Injectable()
export class RfidService {
  constructor(private supabaseService: SupabaseService) {}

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

    // 1. Find the card and join it with the user
    const { data: card, error } = await supabase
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
      .maybeSingle();

    if (error) throw new BadRequestException(error.message);
    if (!card) throw new BadRequestException('Unregistered RFID Card.');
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

    // 2. Find the user's approved vehicle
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

    // 3. Block a second entry while this user is still inside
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

    // 4. Check capacity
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
        target_id: uid,
        details: {
          user_id: card.user_id,
          apc_id: user.apc_id,
          gate_id: GATE_ID,
          summary,
        },
      });

      return {
        valid: false,
        parking_full: true,
        message: 'PARKING FULL. Entry is blocked.',
      };
    }

    // 5. Take the first free slot (conditional update protects against two taps at once)
    const candidates = (slots || [])
      .filter((s) => !s.is_unavailable && s.status === 'free')
      .sort((a, b) => String(a.slot_label).localeCompare(String(b.slot_label)));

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

    // 6. Log the entry
    const { error: logError } = await supabase.from('parking_logs').insert({
      user_id: card.user_id,
      vehicle_id: vehicle ? vehicle.id : null,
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

    return {
      valid: true,
      user: {
        full_name: user.full_name,
        apc_id: user.apc_id,
        role: user.user_type,
        plate_number: vehicle ? vehicle.plate_number : 'No Vehicle',
        vehicle_type: vehicle ? vehicle.vehicle_type : 'N/A',
        slot_label: assigned.slot_label,
      },
    };
  }
}