import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { isValidPlate, normalizePlate } from '../common/plate.util';

const VEHICLE_TYPES = ['car', 'motorcycle', 'bike'];
const PLATE_ERROR = 'Invalid plate number format for the selected vehicle type.';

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

    if (!VEHICLE_TYPES.includes(dto.vehicle_type)) {
      throw new BadRequestException('Vehicle type must be: car, motorcycle, or bike');
    }

    // Validate plate format against the selected vehicle type
    if (
      typeof dto.plate_number !== 'string' ||
      !isValidPlate(dto.plate_number, dto.vehicle_type)
    ) {
      throw new BadRequestException(PLATE_ERROR);
    }
    const formattedPlate = normalizePlate(dto.plate_number);

    const { data: existing } = await supabase
      .from('vehicles')
      .select('id')
      .eq('plate_number', formattedPlate)
      .maybeSingle();

    if (existing) {
      throw new BadRequestException('Plate number is already registered.');
    }

    let orCrUrl: string | null = null;

    if (orCrFile) {
      const fileExt = orCrFile.originalname.split('.').pop();
      const fileName = `${formattedPlate}-${Date.now()}.${fileExt}`;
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
        plate_number: formattedPlate,
        vehicle_type: dto.vehicle_type,
        or_cr_number: dto.or_cr_number || null,
        school_year: dto.school_year || null,
        or_cr_url: orCrUrl,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      // Two submissions at the same moment can both pass the check above
      if ((error as any).code === '23505') {
        throw new BadRequestException('Plate number is already registered.');
      }
      throw new BadRequestException(error.message);
    }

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

    const { data: vehicles, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    if (!vehicles || vehicles.length === 0) return [];

    const userIds = [...new Set(vehicles.map((v) => v.user_id))];

    const { data: users, error: userError } = await supabase
      .from('system_users')
      .select('id, full_name, apc_id, user_type')
      .in('id', userIds);

    if (userError) throw new BadRequestException(userError.message);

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

  // Reject a vehicle with reason and remarks (Task 1)
  async rejectVehicle(vehicleId: string, adminId: string, reason: string, remarks: string) {
    const supabase = this.supabaseService.getClient();

    if (!reason || !remarks) {
      throw new BadRequestException('Rejection reason and remarks are required.');
    }

    const { data, error } = await supabase
      .from('vehicles')
      .update({
        status: 'rejected',
        rejection_reason: reason,
        rejection_remarks: remarks,
        rejected_by: adminId,
        rejected_at: new Date().toISOString(),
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

  // Update a pending/rejected vehicle (Task 2 & 3)
  async updateVehicle(vehicleId: string, userId: string, dto: any, orCrFile?: any) {
    const supabase = this.supabaseService.getClient();

    // 1. Check ownership and status
    const { data: existing, error: fetchError } = await supabase
      .from('vehicles')
      .select('status, user_id, plate_number, or_cr_url')
      .eq('id', vehicleId)
      .single();

    if (fetchError || !existing) throw new NotFoundException('Vehicle not found.');
    if (existing.user_id !== userId) throw new BadRequestException('Unauthorized.');
    if (existing.status === 'approved') {
      throw new BadRequestException('Approved vehicles cannot be edited directly. Contact BMO support for changes.');
    }

    // 2. Validate vehicle type and plate format
    if (!VEHICLE_TYPES.includes(dto?.vehicle_type)) {
      throw new BadRequestException('Vehicle type must be: car, motorcycle, or bike');
    }

    if (
      typeof dto?.plate_number !== 'string' ||
      !isValidPlate(dto.plate_number, dto.vehicle_type)
    ) {
      throw new BadRequestException(PLATE_ERROR);
    }
    const formattedPlate = normalizePlate(dto.plate_number);

    // 3. Check for duplicate plate if plate was changed
    if (formattedPlate !== existing.plate_number) {
      const { data: duplicate } = await supabase
        .from('vehicles')
        .select('id')
        .eq('plate_number', formattedPlate)
        .neq('id', vehicleId)
        .maybeSingle();

      if (duplicate) throw new BadRequestException('Plate number is already registered to another vehicle.');
    }

    // 4. Handle optional OR/CR file upload
    let orCrUrl = existing.or_cr_url;
    if (orCrFile) {
      const fileExt = orCrFile.originalname.split('.').pop();
      const fileName = `${formattedPlate}-${Date.now()}.${fileExt}`;
      const filePath = `${userId}/${fileName}`;

      orCrUrl = await this.supabaseService.uploadFile(
        'or-cr-documents',
        filePath,
        orCrFile,
      );
    }

    // 5. Update and reset to pending
    const { data, error } = await supabase
      .from('vehicles')
      .update({
        plate_number: formattedPlate,
        vehicle_type: dto.vehicle_type,
        or_cr_number: dto.or_cr_number || null,
        school_year: dto.school_year || null,
        or_cr_url: orCrUrl,
        status: 'pending', // Reset to pending
        rejection_reason: null,
        rejection_remarks: null,
        rejected_by: null,
        rejected_at: null,
      })
      .eq('id', vehicleId)
      .select()
      .single();

    if (error) {
      if ((error as any).code === '23505') {
        throw new BadRequestException('Plate number is already registered to another vehicle.');
      }
      throw new BadRequestException(error.message);
    }
    return { message: 'Vehicle updated and set to pending.', vehicle: data };
  }
}