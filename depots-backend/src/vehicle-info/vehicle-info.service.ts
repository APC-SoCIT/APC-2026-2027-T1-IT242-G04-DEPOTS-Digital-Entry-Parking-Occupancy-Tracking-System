import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

const STAFF_ROLES = ['bmo_user', 'bmo_admin'];

// Show only the last 4 characters of a card UID
const maskUid = (uid: string | null) => {
  if (!uid) return null;
  const s = String(uid);
  return s.length <= 4 ? s : `••••${s.slice(-4)}`;
};

@Injectable()
export class VehicleInfoService {
  constructor(private supabaseService: SupabaseService) {}

  async getVehicleDetails(
    vehicleId: string,
    viewer: { userId: string; user_type: string },
  ) {
    const supabase = this.supabaseService.getClient();
    const isStaff = STAFF_ROLES.includes(viewer.user_type);

    const { data: vehicle, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('id', vehicleId)
      .maybeSingle();

    if (error) {
      console.error('Vehicle details failed:', error.message);
      throw new BadRequestException('Could not load the vehicle details. Please try again.');
    }

    // Owners see only their own vehicles. A missing vehicle and someone else's look the same.
    if (!vehicle || (!isStaff && vehicle.user_id !== viewer.userId)) {
      throw new NotFoundException('Vehicle not found.');
    }

    const status = String(vehicle.status || '').toLowerCase();

    // The table has two rejection reason columns; the newer one is used first
    const rejectionReason = vehicle.rejection_reason || vehicle.rejected_reason || null;

    // RFID: a card tied to this vehicle, otherwise an active card on the owner's account
    let card: any = null;

    const { data: vehicleCards } = await supabase
      .from('rfid_cards')
      .select('card_uid, status, issued_at')
      .eq('vehicle_id', vehicle.id)
      .order('issued_at', { ascending: false })
      .limit(1);

    if (vehicleCards && vehicleCards.length > 0) {
      card = { ...vehicleCards[0], scope: 'vehicle' };
    }

    // An account-level card only counts once the vehicle itself is approved
    if (!card && vehicle.user_id && status === 'approved') {
      const { data: userCards } = await supabase
        .from('rfid_cards')
        .select('card_uid, status, issued_at')
        .eq('user_id', vehicle.user_id)
        .eq('status', 'active')
        .order('issued_at', { ascending: false })
        .limit(1);

      if (userCards && userCards.length > 0) {
        card = { ...userCards[0], scope: 'account' };
      }
    }

    const rfid = card
      ? {
          bound: card.status === 'active',
          scope: card.scope,
          card_hint: maskUid(card.card_uid),
          issued_at: card.issued_at,
        }
      : { bound: false, scope: null, card_hint: null, issued_at: null };

    // Registration history, built from the dates on the record
    const history: { event: string; at: string; note?: string }[] = [];
    if (vehicle.created_at) {
      history.push({ event: 'Submitted for review', at: vehicle.created_at });
    }
    if (vehicle.approved_at) {
      history.push({ event: 'Approved by BMO', at: vehicle.approved_at });
    }
    if (vehicle.rejected_at) {
      history.push({
        event: 'Rejected by BMO',
        at: vehicle.rejected_at,
        note: rejectionReason || undefined,
      });
    }
    history.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

    // Staff also see who owns the vehicle
    let owner: any = null;
    if (isStaff && vehicle.user_id) {
      const { data: user } = await supabase
        .from('system_users')
        .select('full_name, apc_id')
        .eq('id', vehicle.user_id)
        .maybeSingle();
      owner = user || null;
    }

    return {
      id: vehicle.id,
      plate_number: vehicle.plate_number,
      vehicle_type: vehicle.vehicle_type,
      or_cr_number: vehicle.or_cr_number || null,
      school_year: vehicle.school_year || null,
      status,
      or_cr_url: vehicle.or_cr_url || null,
      created_at: vehicle.created_at || null,
      rejection_reason: status === 'rejected' ? rejectionReason : null,
      rejection_remarks: status === 'rejected' ? vehicle.rejection_remarks || null : null,
      can_edit: vehicle.user_id === viewer.userId && (status === 'pending' || status === 'rejected'),
      owner,
      rfid,
      history,
    };
  }
}