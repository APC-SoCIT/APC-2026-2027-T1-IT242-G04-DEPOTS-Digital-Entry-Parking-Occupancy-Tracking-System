import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { writeAudit } from '../audit/audit.util';
import { normalizePlate } from '../common/plate.util';
import { CreateVisitorDto, VISITOR_PURPOSES } from './dto/create-visitor.dto';

const UID_PATTERN = /^[A-Za-z0-9:_-]{4,64}$/;
const VISITOR_PLATE_PATTERN = /^[A-Z0-9][A-Z0-9 -]{3,11}$/;

@Injectable()
export class VisitorsService {
  constructor(private supabaseService: SupabaseService) {}

  async createVisitor(dto: CreateVisitorDto, staffId: string) {
    const supabase = this.supabaseService.getClient();

    const name = (dto?.name || '').trim();
    const plate = normalizePlate(dto?.plate_number || '');
    const purpose = dto?.purpose;
    const uid = (dto?.temp_card_uid || '').trim();

    if (name.length < 2 || name.length > 100) {
      throw new BadRequestException('Visitor name must be 2 to 100 characters.');
    }
    if (!VISITOR_PLATE_PATTERN.test(plate)) {
      throw new BadRequestException('Please enter a valid plate number (e.g., ABC 1234).');
    }
    if (!VISITOR_PURPOSES.includes(purpose)) {
      throw new BadRequestException('Please select a valid purpose.');
    }
    if (!UID_PATTERN.test(uid)) {
      throw new BadRequestException(
        'Temporary card UID must be 4 to 64 characters (letters, numbers, - _ :).',
      );
    }

    // The card must not belong to a registered user
    const { data: boundCards, error: boundError } = await supabase
      .from('rfid_cards')
      .select('id')
      .eq('card_uid', uid)
      .eq('status', 'active')
      .limit(1);

    if (boundError) throw new BadRequestException(boundError.message);
    if (boundCards && boundCards.length > 0) {
      throw new BadRequestException('This card UID is bound to a registered user.');
    }

    // ...and must not be held by another visitor
    const { data: activeCards, error: activeError } = await supabase
      .from('visitors')
      .select('id')
      .eq('temp_card_uid', uid)
      .eq('card_returned', false)
      .limit(1);

    if (activeError) throw new BadRequestException(activeError.message);
    if (activeCards && activeCards.length > 0) {
      throw new BadRequestException(
        'This temporary card is already issued to another visitor. Return it first.',
      );
    }

    const { data, error } = await supabase
      .from('visitors')
      .insert({
        name,
        plate_number: plate,
        purpose,
        temp_card_uid: uid,
        entry_time: new Date().toISOString(),
        card_returned: false,
      })
      .select('id, name, plate_number, purpose, temp_card_uid, entry_time, exit_time, card_returned')
      .single();

    if (error) {
      if ((error as any).code === '23505') {
        throw new BadRequestException('This temporary card is already issued to another visitor.');
      }
      throw new BadRequestException(error.message);
    }

    await writeAudit(supabase, {
      action: 'VISITOR_REGISTERED',
      actor_id: staffId,
      target_type: 'visitor',
      target_id: data.id,
      details: { name, plate_number: plate, purpose, temp_card_uid: uid },
    });

    return {
      message: 'Temporary card issued successfully.',
      visitor: { ...data, is_inside: false },
    };
  }

  // Most recent visitors, with a flag for who is currently inside
  async getRecent() {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('visitors')
      .select('id, name, plate_number, purpose, temp_card_uid, entry_time, exit_time, card_returned')
      .order('entry_time', { ascending: false })
      .limit(30);

    if (error) throw new BadRequestException(error.message);

    const visitors = data || [];
    if (visitors.length === 0) return [];

    const ids = visitors.map((v) => v.id);
    const { data: openLogs, error: logError } = await supabase
      .from('parking_logs')
      .select('visitor_id')
      .in('visitor_id', ids)
      .is('exit_time', null);

    if (logError) throw new BadRequestException(logError.message);

    const insideIds = new Set((openLogs || []).map((l) => l.visitor_id));

    return visitors.map((v) => ({ ...v, is_inside: insideIds.has(v.id) }));
  }

  async returnCard(visitorId: string, staffId: string) {
    const supabase = this.supabaseService.getClient();

    const { data: visitor, error: findError } = await supabase
      .from('visitors')
      .select('id, name, temp_card_uid, card_returned')
      .eq('id', visitorId)
      .maybeSingle();

    if (findError) throw new BadRequestException(findError.message);
    if (!visitor) throw new NotFoundException('Visitor not found.');
    if (visitor.card_returned) {
      throw new BadRequestException('This card was already returned.');
    }

    const { data: openLogs, error: logError } = await supabase
      .from('parking_logs')
      .select('id')
      .eq('visitor_id', visitorId)
      .is('exit_time', null)
      .limit(1);

    if (logError) throw new BadRequestException(logError.message);
    if (openLogs && openLogs.length > 0) {
      throw new BadRequestException('This visitor is still inside. Record the exit first.');
    }

    const { data, error } = await supabase
      .from('visitors')
      .update({ card_returned: true })
      .eq('id', visitorId)
      .eq('card_returned', false)
      .select('id')
      .maybeSingle();

    if (error) throw new BadRequestException(error.message);
    if (!data) throw new BadRequestException('This card was already returned.');

    await writeAudit(supabase, {
      action: 'VISITOR_CARD_RETURNED',
      actor_id: staffId,
      target_type: 'visitor',
      target_id: visitorId,
      details: { name: visitor.name, temp_card_uid: visitor.temp_card_uid },
    });

    return { message: 'Card returned.' };
  }
}