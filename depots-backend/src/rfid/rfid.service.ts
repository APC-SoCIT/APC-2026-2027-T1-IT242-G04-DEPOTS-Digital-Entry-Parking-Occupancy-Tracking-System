import { Injectable, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class RfidService {
  constructor(private supabaseService: SupabaseService) {}

  async bindCard(userId: string, cardUid: string) {
    const supabase = this.supabaseService.getClient();

    // 1. Check if the card is already bound and active
    const { data: existingCard, error: checkError } = await supabase
      .from('rfid_cards')
      .select('id, status')
      .eq('card_uid', cardUid)
      .maybeSingle();

    if (checkError) {
      throw new BadRequestException(checkError.message);
    }

    if (existingCard && existingCard.status === 'active') {
      throw new BadRequestException('This RFID card is already bound to an active user.');
    }

    // 2. Insert the new RFID card binding
    // Note: We are using user_id based on your Supabase table screenshot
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

    if (error) {
      throw new BadRequestException(error.message);
    }

    return {
      message: 'RFID card successfully bound.',
      card: data,
    };
  }
}