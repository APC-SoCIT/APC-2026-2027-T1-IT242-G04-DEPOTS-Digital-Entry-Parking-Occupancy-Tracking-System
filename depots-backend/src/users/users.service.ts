import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { DeactivateDto, DEACTIVATION_REASONS } from './dto/deactivate.dto';
import { EditAccountDto } from './dto/edit-account.dto';
import { ChangeRoleDto, ASSIGNABLE_ROLES } from './dto/change-role.dto';
import { writeAudit } from '../audit/audit.util';

const CONTACT_PATTERN = /^[0-9+\-\s()]{7,20}$/;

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
        'id, full_name, apc_id, email, contact_number, user_type, status, approved_by, approved_at, created_at, last_login_at',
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

  // Approve a pending user AND assign their role
  async approveUser(userId: string, adminId: string, role: string) {
    const supabase = this.supabaseService.getClient();

    const { data: target, error: findError } = await supabase
      .from('system_users')
      .select('id, status')
      .eq('id', userId)
      .maybeSingle();

    if (findError) throw new BadRequestException(findError.message);
    if (!target) throw new NotFoundException('User not found.');
    if (target.status !== 'pending') {
      throw new BadRequestException('Only pending accounts can be approved.');
    }

    const { data, error } = await supabase
      .from('system_users')
      .update({
        status: 'approved',
        user_type: role,
        approved_by: adminId,
        approved_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .eq('status', 'pending')
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('User not found.');

    return {
      message: `User approved successfully with role: ${role}.`,
      user: data,
    };
  }

  // Reject a pending user (a reason is required)
  async rejectUser(userId: string, adminId: string, reason: string) {
    const supabase = this.supabaseService.getClient();

    const cleaned = (reason || '').trim();
    if (cleaned.length < 3) {
      throw new BadRequestException('A rejection reason is required.');
    }
    if (cleaned.length > 300) {
      throw new BadRequestException('Rejection reason must be 300 characters or less.');
    }

    const { data: target, error: findError } = await supabase
      .from('system_users')
      .select('id, status, full_name, apc_id')
      .eq('id', userId)
      .maybeSingle();

    if (findError) throw new BadRequestException(findError.message);
    if (!target) throw new NotFoundException('User not found.');
    if (target.status !== 'pending') {
      throw new BadRequestException('Only pending accounts can be rejected.');
    }

    const { data, error } = await supabase
      .from('system_users')
      .update({
        status: 'rejected',
        rejected_reason: cleaned,
      })
      .eq('id', userId)
      .eq('status', 'pending')
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('User not found.');

    await writeAudit(supabase, {
      action: 'USER_REJECTED',
      actor_id: adminId,
      target_type: 'system_user',
      target_id: userId,
      details: {
        full_name: target.full_name,
        apc_id: target.apc_id,
        reason: cleaned,
      },
    });

    return {
      message: 'User rejected.',
      user: data,
    };
  }

  // Edit a user's name and contact number
  async editAccount(userId: string, adminId: string, dto: EditAccountDto) {
    const supabase = this.supabaseService.getClient();

    const hasName = dto?.full_name !== undefined && dto?.full_name !== null;
    const hasContact = dto?.contact_number !== undefined && dto?.contact_number !== null;
    if (!hasName && !hasContact) {
      throw new BadRequestException('Nothing to update.');
    }

    const fullName = hasName ? String(dto.full_name).trim() : null;
    const contact = hasContact ? String(dto.contact_number).trim() : null;

    if (fullName !== null && (fullName.length < 2 || fullName.length > 100)) {
      throw new BadRequestException('Full name must be 2 to 100 characters.');
    }
    if (contact !== null && contact !== '' && !CONTACT_PATTERN.test(contact)) {
      throw new BadRequestException(
        'Contact number is not valid. Use digits, +, spaces, dashes or parentheses (7 to 20 characters).',
      );
    }

    const { data: target, error: findError } = await supabase
      .from('system_users')
      .select('id, full_name, apc_id, contact_number, status')
      .eq('id', userId)
      .maybeSingle();

    if (findError) throw new BadRequestException(findError.message);
    if (!target) throw new NotFoundException('User not found.');
    if (target.status !== 'approved') {
      throw new BadRequestException('Only active accounts can be edited.');
    }

    const updates: Record<string, any> = {};
    const before: Record<string, any> = {};
    const after: Record<string, any> = {};

    if (fullName !== null && fullName !== target.full_name) {
      updates.full_name = fullName;
      before.full_name = target.full_name;
      after.full_name = fullName;
    }

    if (contact !== null) {
      const newContact = contact === '' ? null : contact;
      if (newContact !== (target.contact_number ?? null)) {
        updates.contact_number = newContact;
        before.contact_number = target.contact_number ?? null;
        after.contact_number = newContact;
      }
    }

    if (Object.keys(updates).length === 0) {
      throw new BadRequestException('No changes to save.');
    }

    const { data, error } = await supabase
      .from('system_users')
      .update(updates)
      .eq('id', userId)
      .eq('status', 'approved')
      .select('id, full_name, apc_id, contact_number, user_type, status')
      .maybeSingle();

    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('User not found.');

    await writeAudit(supabase, {
      action: 'USER_ACCOUNT_EDITED',
      actor_id: adminId,
      target_type: 'system_user',
      target_id: userId,
      details: { apc_id: target.apc_id, before, after },
    });

    return { message: 'Account updated.', user: data };
  }

  // Change an approved user's role (BMO Admin cannot be assigned)
  async changeRole(userId: string, adminId: string, dto: ChangeRoleDto) {
    const supabase = this.supabaseService.getClient();

    const role = dto?.role;

    if (role === 'bmo_admin') {
      throw new BadRequestException('The BMO Admin role cannot be assigned.');
    }
    if (!role || !ASSIGNABLE_ROLES.includes(role)) {
      throw new BadRequestException(
        `Invalid role. Must be one of: ${ASSIGNABLE_ROLES.join(', ')}`,
      );
    }
    if (userId === adminId) {
      throw new BadRequestException('You cannot change your own role.');
    }

    const { data: target, error: findError } = await supabase
      .from('system_users')
      .select('id, full_name, apc_id, user_type, status')
      .eq('id', userId)
      .maybeSingle();

    if (findError) throw new BadRequestException(findError.message);
    if (!target) throw new NotFoundException('User not found.');

    if (target.status !== 'approved') {
      throw new BadRequestException('Only active accounts can have their role changed.');
    }
    if (target.user_type === 'bmo_admin') {
      throw new BadRequestException('BMO Admin accounts cannot be changed here.');
    }
    if (target.user_type === role) {
      throw new BadRequestException('This user already has that role.');
    }

    const { data, error } = await supabase
      .from('system_users')
      .update({ user_type: role })
      .eq('id', userId)
      .eq('status', 'approved')
      .select('id, full_name, apc_id, user_type, status')
      .maybeSingle();

    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('User not found.');

    await writeAudit(supabase, {
      action: 'USER_ROLE_CHANGED',
      actor_id: adminId,
      target_type: 'system_user',
      target_id: userId,
      details: {
        full_name: target.full_name,
        apc_id: target.apc_id,
        old_role: target.user_type,
        new_role: role,
        changed_at: new Date().toISOString(),
      },
    });

    return {
      message: `Role changed from ${target.user_type} to ${role}.`,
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
      .select('id, full_name, apc_id, user_type, status')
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

    await writeAudit(supabase, {
      action: 'USER_DEACTIVATED',
      actor_id: adminId,
      target_type: 'system_user',
      target_id: userId,
      details: {
        full_name: target.full_name,
        apc_id: target.apc_id,
        reason: dto.reason,
        note: dto.reason === 'other' ? note : null,
      },
    });

    return {
      message: 'User deactivated.',
      user: data,
    };
  }

  // Undo a deactivation
  async reactivateUser(userId: string, adminId: string) {
    const supabase = this.supabaseService.getClient();

    const { data: target, error: findError } = await supabase
      .from('system_users')
      .select('id, full_name, apc_id, status')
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

    await writeAudit(supabase, {
      action: 'USER_REACTIVATED',
      actor_id: adminId,
      target_type: 'system_user',
      target_id: userId,
      details: { full_name: target.full_name, apc_id: target.apc_id },
    });

    return {
      message: 'User reactivated.',
      user: data,
    };
  }
}