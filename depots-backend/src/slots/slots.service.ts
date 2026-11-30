import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { computeSlotSummary } from './slot-utils';
import { writeAudit } from '../audit/audit.util';
import { MarkUnavailableDto, UNAVAILABLE_REASONS } from './dto/mark-unavailable.dto';

const SLOT_COLUMNS =
  'id, slot_label, level, status, updated_at, is_unavailable, unavailable_reason, unavailable_note, unavailable_by, unavailable_at';

@Injectable()
export class SlotsService {
  constructor(private supabaseService: SupabaseService) {}

  async getSlots() {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('parking_slots')
      .select(SLOT_COLUMNS)
      .order('slot_label', { ascending: true });

    if (error) throw new BadRequestException(error.message);

    const slots = data || [];
    return { slots, summary: computeSlotSummary(slots) };
  }

  async markUnavailable(slotId: string, staffId: string, dto: MarkUnavailableDto) {
    const supabase = this.supabaseService.getClient();

    if (!dto?.reason || !UNAVAILABLE_REASONS.includes(dto.reason)) {
      throw new BadRequestException('Please select a valid reason.');
    }

    const note = (dto.note || '').trim();
    if (dto.reason === 'other' && note.length < 3) {
      throw new BadRequestException('Please type the reason when selecting "Other".');
    }
    if (note.length > 200) {
      throw new BadRequestException('Reason note must be 200 characters or less.');
    }

    const { data: slot, error: findError } = await supabase
      .from('parking_slots')
      .select('id, slot_label, status, is_unavailable')
      .eq('id', slotId)
      .maybeSingle();

    if (findError) throw new BadRequestException(findError.message);
    if (!slot) throw new NotFoundException('Slot not found.');

    if (slot.is_unavailable) {
      throw new BadRequestException('This slot is already marked unavailable.');
    }
    if (slot.status === 'occupied') {
      throw new BadRequestException(
        'This slot is currently occupied and cannot be marked unavailable.',
      );
    }

    const { data, error } = await supabase
      .from('parking_slots')
      .update({
        is_unavailable: true,
        unavailable_reason: dto.reason,
        unavailable_note: dto.reason === 'other' ? note : null,
        unavailable_by: staffId,
        unavailable_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', slotId)
      .eq('is_unavailable', false)
      .neq('status', 'occupied')
      .select(SLOT_COLUMNS)
      .maybeSingle();

    if (error) throw new BadRequestException(error.message);
    if (!data) {
      throw new BadRequestException(
        'The slot changed while you were editing. Please refresh and try again.',
      );
    }

    await writeAudit(supabase, {
      action: 'SLOT_MARKED_UNAVAILABLE',
      actor_id: staffId,
      target_type: 'parking_slot',
      target_id: slotId,
      details: {
        slot_label: slot.slot_label,
        reason: dto.reason,
        note: dto.reason === 'other' ? note : null,
      },
    });

    return { message: `Slot ${slot.slot_label} marked unavailable.`, slot: data };
  }

  async clearOverride(slotId: string, staffId: string) {
    const supabase = this.supabaseService.getClient();

    const { data: slot, error: findError } = await supabase
      .from('parking_slots')
      .select('id, slot_label, is_unavailable, unavailable_reason')
      .eq('id', slotId)
      .maybeSingle();

    if (findError) throw new BadRequestException(findError.message);
    if (!slot) throw new NotFoundException('Slot not found.');

    if (!slot.is_unavailable) {
      throw new BadRequestException('This slot has no manual override to clear.');
    }

    const { data, error } = await supabase
      .from('parking_slots')
      .update({
        is_unavailable: false,
        unavailable_reason: null,
        unavailable_note: null,
        unavailable_by: null,
        unavailable_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', slotId)
      .eq('is_unavailable', true)
      .select(SLOT_COLUMNS)
      .maybeSingle();

    if (error) throw new BadRequestException(error.message);
    if (!data) {
      throw new BadRequestException(
        'The slot changed while you were editing. Please refresh and try again.',
      );
    }

    await writeAudit(supabase, {
      action: 'SLOT_OVERRIDE_CLEARED',
      actor_id: staffId,
      target_type: 'parking_slot',
      target_id: slotId,
      details: {
        slot_label: slot.slot_label,
        previous_reason: slot.unavailable_reason,
      },
    });

    return { message: `Override cleared for slot ${slot.slot_label}.`, slot: data };
  }
}