import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class UsersService {
  constructor(private supabaseService: SupabaseService) {}

  async getPending() {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, apc_id, role, status, created_at')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async getApproved() {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, apc_id, role, status, approved_by, approved_at, created_at')
      .eq('status', 'approved')
      .order('approved_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);
    return data;
  }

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
