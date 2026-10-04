import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { SupabaseService } from '../supabase/supabase.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private supabaseService: SupabaseService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const supabase = this.supabaseService.getClient();

    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('apc_id', dto.apc_id)
      .maybeSingle();

    if (existing) {
      throw new BadRequestException('APC ID is already registered.');
    }

    const password_hash = await bcrypt.hash(dto.password, 10);

    const autoApproveRoles = ['student', 'faculty', 'staff'];
    const status = autoApproveRoles.includes(dto.user_type) ? 'approved' : 'pending';

    const { data, error } = await supabase
      .from('users')
      .insert({
        full_name: dto.full_name,
        apc_id: dto.apc_id,
        email: dto.email || null,
        password_hash,
        user_type: dto.user_type,
        status: status,
        approved_at: status === 'approved' ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);

    const message = status === 'approved'
      ? 'Registration successful. You can now log in.'
      : 'Registration submitted. Please wait for BMO Admin approval.';

    return {
      message,
      user: {
        id: data.id,
        full_name: data.full_name,
        apc_id: data.apc_id,
        email: data.email,
        user_type: data.user_type,
        status: data.status,
      },
    };
  }

  async login(dto: LoginDto) {
    const supabase = this.supabaseService.getClient();

    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('apc_id', dto.apc_id)
      .maybeSingle();

    if (error || !user) {
      throw new UnauthorizedException('Invalid APC ID or password.');
    }

    if (!user.password_hash) {
      throw new UnauthorizedException('Account has no password set.');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.password_hash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid APC ID or password.');
    }

    if (user.status === 'pending') {
      throw new UnauthorizedException('Your account is pending approval by the BMO Admin.');
    }

    if (user.status === 'rejected') {
      throw new UnauthorizedException(
        `Your account was rejected. Reason: ${user.rejected_reason || 'Not specified'}`,
      );
    }

    if (user.status !== 'approved') {
      throw new UnauthorizedException('Account is not active.');
    }

    const payload = {
      sub: user.id,
      apc_id: user.apc_id,
      user_type: user.user_type,
    };

    const token = this.jwtService.sign(payload);

    return {
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        apc_id: user.apc_id,
        email: user.email,
        user_type: user.user_type,
        status: user.status,
      },
    };
  }

  async me(userId: string) {
    const supabase = this.supabaseService.getClient();

    const { data: user, error } = await supabase
      .from('users')
      .select('id, full_name, apc_id, email, user_type, status, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (error || !user) throw new UnauthorizedException('User not found.');
    return user;
  }
}
