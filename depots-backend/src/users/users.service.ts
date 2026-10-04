import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class UsersService {
  constructor(private supabaseService: SupabaseService) {}

  // Pending accounts for BMO Admin (guard + bmo_user only)
  async getPending() {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, apc_id, user_type, status, created_at')
      .eq('status', 'pending')
      .in('user_type', ['guard', 'bmo_user'])
      .order('created_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  // Approved accounts for BMO Admin (guard + bmo_user only)
  async getApproved() {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, apc_id, user_type, status, approved_by, approved_at, created_at')
      .eq('status', 'approved')
      .in('user_type', ['guard', 'bmo_user'])
      .order('approved_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  // Approve a user (guard or bmo_user)
  async approveUser(userId: string, adminId: string) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('users')
      .update({
        status: 'approved',
        approved_by: adminId,
        approved_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('User not found.');

    return {
      message: 'User approved successfully.',
      user: data,
    };
  }

  // Reject a user
  async rejectUser(userId: string, reason: string) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('users')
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
