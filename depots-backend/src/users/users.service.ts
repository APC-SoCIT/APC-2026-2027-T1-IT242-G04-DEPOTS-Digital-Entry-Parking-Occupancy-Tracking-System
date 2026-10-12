import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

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

  // Approved accounts — all approved users
  async getApproved() {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('system_users')
      .select('id, full_name, apc_id, email, user_type, status, approved_by, approved_at, created_at')
      .eq('status', 'approved')
      .order('approved_at', { ascending: false });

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
}