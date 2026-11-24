import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { DeactivateDto, DEACTIVATION_REASONS } from './dto/deactivate.dto';

@Injectable()
export class UsersService {
  constructor(private supabaseService: SupabaseService) {}

  // Pending accounts — all unassigned accounts (no user_type yet)
  async getPending() {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('system_users')
      .select('id, full_name, apc_id, email, user_type, status, id_url, created_at')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  // Active accounts — all approved users
  async getApproved() {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('system_users')
      .select(
        'id, full_name, apc_id, email, user_type, status, approved_by, approved_at, created_at, last_login_at',
      )
      .eq('status', 'approved')
      .order('approved_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  // Inactive (soft-deleted) accounts
  async getInactive() {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('system_users')
      .select(
        'id, full_name, apc_id, email, user_type, status, deactivated_at, deactivation_reason, deactivation_note, deactivated_by, last_login_at',
      )
      .eq('status', 'inactive')
      .order('deactivated_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  // Approve a user AND assign their role
  async approveUser(userId: string, adminId: string, role: string) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('system_users')
      .update({
        status: 'approved',
        user_type: role,
        approved_by: adminId,
        approved_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('User not found.');

    return {
      message: `User approved successfully with role: ${role}.`,
      user: data,
    };
  }

  // Reject a user
  async rejectUser(userId: string, reason: string) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('system_users')
      .update({
        status: 'rejected',
        rejected_reason: reason || 'Rejected by admin',
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('User not found.');

    return {
      message: 'User rejected.',
      user: data,
    };
  }

  // Soft delete: mark the account inactive (nothing is removed from the database,
  // so parking_logs and other history stay intact)
  async deactivateUser(userId: string, adminId: string, dto: DeactivateDto) {
    const supabase = this.supabaseService.getClient();

    if (userId === adminId) {
      throw new BadRequestException('You cannot deactivate your own account.');
    }

    if (!dto?.reason || !DEACTIVATION_REASONS.includes(dto.reason)) {
      throw new BadRequestException('Please select a valid reason.');
    }

    const note = (dto.note || '').trim();
    if (dto.reason === 'other' && note.length < 3) {
      throw new BadRequestException('Please type the reason when selecting "Other".');
    }
    if (note.length > 300) {
      throw new BadRequestException('Reason note must be 300 characters or less.');
    }

    const { data: target, error: findError } = await supabase
      .from('system_users')
      .select('id, user_type, status')
      .eq('id', userId)
      .maybeSingle();

    if (findError) throw new BadRequestException(findError.message);
    if (!target) throw new NotFoundException('User not found.');

    if (target.user_type === 'bmo_admin') {
      throw new BadRequestException('BMO Admin accounts cannot be deactivated here.');
    }

    if (target.status !== 'approved') {
      throw new BadRequestException('Only active accounts can be deactivated.');
    }

    const { data, error } = await supabase
      .from('system_users')
      .update({
        status: 'inactive',
        deactivated_at: new Date().toISOString(),
        deactivation_reason: dto.reason,
        deactivation_note: dto.reason === 'other' ? note : null,
        deactivated_by: adminId,
      })
      .eq('id', userId)
      .eq('status', 'approved')
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('User not found.');

    return {
      message: 'User deactivated.',
      user: data,
    };
  }

  // Undo a deactivation
  async reactivateUser(userId: string) {
    const supabase = this.supabaseService.getClient();

    const { data: target, error: findError } = await supabase
      .from('system_users')
      .select('id, status')
      .eq('id', userId)
      .maybeSingle();

    if (findError) throw new BadRequestException(findError.message);
    if (!target) throw new NotFoundException('User not found.');

    if (target.status !== 'inactive') {
      throw new BadRequestException('Only inactive accounts can be reactivated.');
    }

    const { data, error } = await supabase
      .from('system_users')
      .update({
        status: 'approved',
        deactivated_at: null,
        deactivation_reason: null,
        deactivation_note: null,
        deactivated_by: null,
      })
      .eq('id', userId)
      .eq('status', 'inactive')
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('User not found.');

    return {
      message: 'User reactivated.',
      user: data,
    };
  }
}