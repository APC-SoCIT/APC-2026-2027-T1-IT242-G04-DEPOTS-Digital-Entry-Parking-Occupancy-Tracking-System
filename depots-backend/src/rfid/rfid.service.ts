import { Injectable, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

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
    const supabase = this.supabaseService.getClient();

    // 1. Find the card and join it with the user
    const { data: card, error } = await supabase
      .from('rfid_cards')
      .select(`
        status,
        user_id,
        system_users (
          full_name,
          apc_id,
          user_type
        )
      `)
      .eq('card_uid', cardUid)
      .maybeSingle();

    if (error) throw new BadRequestException(error.message);
    if (!card) throw new BadRequestException('Unregistered RFID Card.');
    if (card.status !== 'active') throw new BadRequestException('Card is inactive.');

    const user = card.system_users as any;
    if (!user) throw new BadRequestException('User record not found.');

    // 2. Fetch the user's approved vehicle
    const { data: vehicle } = await supabase
      .from('vehicles')
      .select('plate_number, vehicle_type')
      .eq('user_id', card.user_id) 
      .eq('status', 'approved')
      .maybeSingle();

    return {
      valid: true,
      user: {
        full_name: user.full_name,
        apc_id: user.apc_id,
        role: user.user_type,
        plate_number: vehicle ? vehicle.plate_number : 'No Vehicle',
        vehicle_type: vehicle ? vehicle.vehicle_type : 'N/A'
      }
    };
  }
}