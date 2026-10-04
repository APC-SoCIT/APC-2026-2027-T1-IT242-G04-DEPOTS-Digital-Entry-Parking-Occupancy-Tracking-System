import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { RegisterVehicleDto } from './dto/register-vehicle.dto';

@Injectable()
export class VehiclesService {
  constructor(private supabaseService: SupabaseService) {}

  // Register a new vehicle (Student/Faculty/Staff)
  async register(userId: string, dto: RegisterVehicleDto) {
    const supabase = this.supabaseService.getClient();

    // Check if plate number already exists
    const { data: existing } = await supabase
      .from('vehicles')
      .select('id')
      .eq('plate_number', dto.plate_number)
      .maybeSingle();

    if (existing) {
      throw new BadRequestException('Plate number is already registered.');
    }

    const { data, error } = await supabase
      .from('vehicles')
      .insert({
        user_id: userId,
        plate_number: dto.plate_number,
        vehicle_type: dto.vehicle_type,
        or_cr_number: dto.or_cr_number || null,
        school_year: dto.school_year || null,
        status: 'pending',
      })
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);

    return {
      message: 'Vehicle registration submitted. Please wait for BMO User approval.',
      vehicle: data,
    };
  }

  // Get my vehicles (for the logged-in user)
  async getMyVehicles(userId: string) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  // Get all pending vehicles (for BMO User)
  async getPendingVehicles() {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('vehicles')
      .select(`
        *,
        user:users!vehicles_user_id_fkey (
          full_name,
          apc_id,
          user_type
        )
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  // Approve a vehicle (BMO User)
  async approveVehicle(vehicleId: string, adminId: string) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('vehicles')
      .update({
        status: 'approved',
        approved_by: adminId,
        approved_at: new Date().toISOString(),
      })
      .eq('id', vehicleId)
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('Vehicle not found.');

    return {
      message: 'Vehicle approved successfully.',
      vehicle: data,
    };
  }

  // Reject a vehicle (BMO User)
  async rejectVehicle(vehicleId: string, reason: string) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('vehicles')
      .update({
        status: 'rejected',
        rejected_reason: reason || 'Rejected by BMO User',
      })
      .eq('id', vehicleId)
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('Vehicle not found.');

    return {
      message: 'Vehicle rejected.',
      vehicle: data,
    };
  }
}
