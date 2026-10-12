import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class VehiclesService {
  constructor(private supabaseService: SupabaseService) {}

  // Register a new vehicle with OR/CR file upload
  async register(
    userId: string,
    dto: {
      plate_number: string;
      vehicle_type: string;
      or_cr_number?: string | null;
      school_year?: string | null;
    },
    orCrFile: any,
  ) {
    const supabase = this.supabaseService.getClient();

    const { data: existing } = await supabase
      .from('vehicles')
      .select('id')
      .eq('plate_number', dto.plate_number)
      .maybeSingle();

    if (existing) {
      throw new BadRequestException('Plate number is already registered.');
    }

    let orCrUrl: string | null = null;

    if (orCrFile) {
      const fileExt = orCrFile.originalname.split('.').pop();
      const fileName = `${dto.plate_number}-${Date.now()}.${fileExt}`;
      const filePath = `${userId}/${fileName}`;

      orCrUrl = await this.supabaseService.uploadFile(
        'or-cr-documents',
        filePath,
        orCrFile,
      );
    }

    const { data, error } = await supabase
      .from('vehicles')
      .insert({
        user_id: userId,
        plate_number: dto.plate_number,
        vehicle_type: dto.vehicle_type,
        or_cr_number: dto.or_cr_number || null,
        school_year: dto.school_year || null,
        or_cr_url: orCrUrl,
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

  // Get my vehicles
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

  // Get all pending vehicles with owner info (for BMO User)
  async getPendingVehicles() {
    const supabase = this.supabaseService.getClient();

    // Step 1: Fetch pending vehicles
    const { data: vehicles, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    if (!vehicles || vehicles.length === 0) return [];

    // Step 2: Fetch user info from system_users (Path A)
    const userIds = [...new Set(vehicles.map((v) => v.user_id))];

    const { data: users, error: userError } = await supabase
      .from('system_users')
      .select('id, full_name, apc_id, user_type')
      .in('id', userIds);

    if (userError) throw new BadRequestException(userError.message);

    // Step 3: Merge user info into each vehicle
    const userMap = new Map((users || []).map((u) => [u.id, u]));

    return vehicles.map((v) => ({
      ...v,
      user: userMap.get(v.user_id) || null,
    }));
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