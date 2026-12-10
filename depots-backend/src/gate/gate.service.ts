import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { MqttService } from '../mqtt/mqtt.service';
import { writeAudit } from '../audit/audit.util';
import { normalizePlate } from '../common/plate.util';
import { EmergencyOverrideDto, OVERRIDE_REASONS } from './dto/emergency-override.dto';

const GATE_ID = 'GATE-1';

@Injectable()
export class GateService {
  private readonly logger = new Logger(GateService.name);

  constructor(
    private supabaseService: SupabaseService,
    private mqttService: MqttService,
  ) {}

  private async findOpenLog(
    supabase: any,
    column: 'user_id' | 'vehicle_id' | 'visitor_id',
    value: string,
  ) {
    const { data, error } = await supabase
      .from('parking_logs')
      .select('id, user_id, vehicle_id, visitor_id, slot_id, entry_time')
      .eq(column, value)
      .is('exit_time', null)
      .order('entry_time', { ascending: false })
      .limit(1);

    if (error) throw new BadRequestException(error.message);
    return data && data.length > 0 ? data[0] : null;
  }

  // Ensures a user cannot have more than 1 vehicle active inside at the same time
  private async checkUserActiveParkingLog(supabase: any, userId: string) {
    const active = await this.findOpenLog(supabase, 'user_id', userId);
    if (active) {
      throw new BadRequestException(
        'User already has an active vehicle parked inside the facility. Limit is 1 vehicle per user.',
      );
    }
  }

  // Gate Entry verification before granting access
  async processEntry(identifier: string, staffId: string) {
    const raw = (identifier || '').toString().trim();
    if (!raw || raw.length > 64) {
      throw new BadRequestException('Enter a plate number or card UID.');
    }

    const supabase = this.supabaseService.getClient();

    // 1. Registered user card check
    const { data: cards, error: cardError } = await supabase
      .from('rfid_cards')
      .select('user_id')
      .eq('card_uid', raw)
      .order('issued_at', { ascending: false })
      .limit(1);

    if (cardError) throw new BadRequestException(cardError.message);
    if (cards && cards.length > 0 && cards[0].user_id) {
      const userId = cards[0].user_id;
      await this.checkUserActiveParkingLog(supabase, userId);
    }

    // 2. Plate lookup check
    const plate = normalizePlate(raw);
    const { data: vehicles } = await supabase
      .from('vehicles')
      .select('id, user_id')
      .eq('plate_number', plate)
      .limit(1);

    if (vehicles && vehicles.length > 0 && vehicles[0].user_id) {
      await this.checkUserActiveParkingLog(supabase, vehicles[0].user_id);
    }
  }

  // Works out which open parking log the input points to:
  // a registered card UID, a visitor card UID, or a plate number
  private async resolveOpenLog(supabase: any, raw: string) {
    // 1. Registered user card
    const { data: cards, error: cardError } = await supabase
      .from('rfid_cards')
      .select('user_id')
      .eq('card_uid', raw)
      .order('issued_at', { ascending: false })
      .limit(1);

    if (cardError) throw new BadRequestException(cardError.message);
    if (cards && cards.length > 0 && cards[0].user_id) {
      const log = await this.findOpenLog(supabase, 'user_id', cards[0].user_id);
      if (!log) {
        throw new BadRequestException(
          'No active entry found for this card. It may have already exited.',
        );
      }
      return log;
    }

    // 2. Visitor temporary card
    const { data: visitorCards, error: visitorCardError } = await supabase
      .from('visitors')
      .select('id')
      .eq('temp_card_uid', raw)
      .order('entry_time', { ascending: false })
      .limit(1);

    if (visitorCardError) throw new BadRequestException(visitorCardError.message);
    if (visitorCards && visitorCards.length > 0) {
      const log = await this.findOpenLog(supabase, 'visitor_id', visitorCards[0].id);
      if (!log) {
        throw new BadRequestException(
          'No active entry found for this visitor card. It may have already exited.',
        );
      }
      return log;
    }

    // 3. Plate number (registered vehicle first, then an active visitor)
    const plate = normalizePlate(raw);

    const { data: vehicles, error: vehicleError } = await supabase
      .from('vehicles')
      .select('id, user_id')
      .eq('plate_number', plate)
      .limit(1);

    if (vehicleError) throw new BadRequestException(vehicleError.message);
    if (vehicles && vehicles.length > 0) {
      const vehicle = vehicles[0];
      const byVehicle = await this.findOpenLog(supabase, 'vehicle_id', vehicle.id);
      const log =
        byVehicle ||
        (vehicle.user_id ? await this.findOpenLog(supabase, 'user_id', vehicle.user_id) : null);
      if (!log) {
        throw new BadRequestException(
          `No active entry found for plate ${plate}. It may have already exited.`,
        );
      }
      return log;
    }

    const { data: visitorsByPlate, error: visitorPlateError } = await supabase
      .from('visitors')
      .select('id')
      .eq('plate_number', plate)
      .eq('card_returned', false)
      .order('entry_time', { ascending: false })
      .limit(1);

    if (visitorPlateError) throw new BadRequestException(visitorPlateError.message);
    if (visitorsByPlate && visitorsByPlate.length > 0) {
      const log = await this.findOpenLog(supabase, 'visitor_id', visitorsByPlate[0].id);
      if (!log) {
        throw new BadRequestException(
          `No active entry found for plate ${plate}. It may have already exited.`,
        );
      }
      return log;
    }

    throw new BadRequestException(
      'No registered card, visitor card, or vehicle matches that input.',
    );
  }

  // Simulate / Process Exit: close the log, free the slot, and publish compact MQTT event
  async processExit(identifier: string, staffId: string) {
    const raw = (identifier || '').toString().trim();
    if (!raw || raw.length > 64) {
      throw new BadRequestException('Enter a plate number or card UID.');
    }

    const supabase = this.supabaseService.getClient();
    const log = await this.resolveOpenLog(supabase, raw);

    // Who is leaving
    let name = 'Unknown';
    let plate: string | null = null;
    const isVisitor = !!log.visitor_id;

    if (log.visitor_id) {
      const { data: visitor } = await supabase
        .from('visitors')
        .select('name, plate_number')
        .eq('id', log.visitor_id)
        .maybeSingle();
      if (visitor) {
        name = visitor.name;
        plate = visitor.plate_number;
      }
    } else {
      if (log.user_id) {
        const { data: user } = await supabase
          .from('system_users')
          .select('full_name')
          .eq('id', log.user_id)
          .maybeSingle();
        if (user) name = user.full_name;
      }
      if (log.vehicle_id) {
        const { data: vehicle } = await supabase
          .from('vehicles')
          .select('plate_number')
          .eq('id', log.vehicle_id)
          .maybeSingle();
        if (vehicle) plate = vehicle.plate_number;
      }
    }

    let slotLabel: string | null = null;
    if (log.slot_id) {
      const { data: slot } = await supabase
        .from('parking_slots')
        .select('slot_label')
        .eq('id', log.slot_id)
        .maybeSingle();
      slotLabel = slot ? slot.slot_label : null;
    }

    // Close the log (conditional update protects against a double click)
    const exitTime = new Date().toISOString();
    const { data: closed, error: closeError } = await supabase
      .from('parking_logs')
      .update({ exit_time: exitTime, status: 'completed' })
      .eq('id', log.id)
      .is('exit_time', null)
      .select('id')
      .maybeSingle();

    if (closeError) throw new BadRequestException(closeError.message);
    if (!closed) {
      throw new BadRequestException('This entry was already closed. Please refresh.');
    }

    // Free the slot
    if (log.slot_id) {
      await supabase
        .from('parking_slots')
        .update({ status: 'free', updated_at: exitTime })
        .eq('id', log.slot_id)
        .eq('status', 'occupied');
    }

    // Visitors also get an exit time on their own record
    if (log.visitor_id) {
      await supabase
        .from('visitors')
        .update({ exit_time: exitTime })
        .eq('id', log.visitor_id);
    }

    const durationMinutes = Math.max(
      0,
      Math.round((new Date(exitTime).getTime() - new Date(log.entry_time).getTime()) / 60000),
    );

    await writeAudit(supabase, {
      action: 'GATE_EXIT',
      actor_id: staffId,
      target_type: 'parking_log',
      target_id: log.id,
      details: {
        identifier: raw,
        name,
        plate_number: plate,
        slot_label: slotLabel,
        is_visitor: isVisitor,
        gate_id: GATE_ID,
        duration_minutes: durationMinutes,
      },
    });

    try {
      this.mqttService.publishFeed('depots-exit-gate', {
        gate_id: GATE_ID,
        slot_label: slotLabel,
        plate_number: plate || 'No Vehicle',
        duration_minutes: durationMinutes,
      });
      if (slotLabel) {
        this.mqttService.publishFeed('depots-slot-status', {
          slot_label: slotLabel,
          status: 'free',
        });
      }
    } catch (err: any) {
      this.logger.warn(
        `Exit recorded, but MQTT publish failed: ${err?.message || err}`,
      );
    }

    return {
      message: 'Exit recorded.',
      exit: {
        full_name: name,
        plate_number: plate || 'No Vehicle',
        slot_label: slotLabel,
        is_visitor: isVisitor,
        entry_time: log.entry_time,
        exit_time: exitTime,
        duration_minutes: durationMinutes,
      },
    };
  }

  // Emergency Override: the audit row is the record + MQTT barrier command
  async emergencyOverride(dto: EmergencyOverrideDto, staffId: string) {
    const supabase = this.supabaseService.getClient();

    const action = dto?.action;
    if (action !== 'open' && action !== 'close') {
      throw new BadRequestException('Action must be open or close.');
    }

    let reason: string | null = null;
    if (action === 'open') {
      if (!dto.reason || !OVERRIDE_REASONS.includes(dto.reason)) {
        throw new BadRequestException('Please select a valid override reason.');
      }
      reason = dto.reason;
    }

    // Saved directly (not best-effort) so the barrier never changes without a record
    const { error } = await supabase.from('audit_logs').insert({
      action: action === 'open' ? 'EMERGENCY_OVERRIDE_OPEN' : 'EMERGENCY_OVERRIDE_CLOSE',
      actor_id: staffId,
      target_type: 'gate',
      target_id: GATE_ID,
      details: { reason, gate_id: GATE_ID },
    });

    if (error) {
      throw new BadRequestException(
        'The override could not be recorded, so it was not applied. Please try again.',
      );
    }

    const barrierCommand = action === 'open' ? 'OPEN' : 'CLOSE';
    try {
      this.mqttService.publishFeed('depots-barrier', barrierCommand);
    } catch (err: any) {
      this.logger.warn(
        `Override logged, but MQTT publish to depots-barrier failed: ${err?.message || err}`,
      );
    }

    return {
      message: action === 'open' ? 'Barrier opened (override logged).' : 'Barrier closed.',
      state: action === 'open' ? 'open' : 'closed',
    };
  }

  // Latest override state (so a page refresh does not reset it)
  async getBarrierState() {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('audit_logs')
      .select('action, details, created_at')
      .in('action', ['EMERGENCY_OVERRIDE_OPEN', 'EMERGENCY_OVERRIDE_CLOSE'])
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) throw new BadRequestException(error.message);

    const last = data && data.length > 0 ? data[0] : null;
    if (!last || last.action === 'EMERGENCY_OVERRIDE_CLOSE') {
      return { state: 'closed', since: last ? last.created_at : null, reason: null };
    }

    return {
      state: 'open',
      since: last.created_at,
      reason: last.details ? last.details.reason : null,
    };
  }
}