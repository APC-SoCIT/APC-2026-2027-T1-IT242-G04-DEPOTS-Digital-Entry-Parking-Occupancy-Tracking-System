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

    // Check if APC ID already exists
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('apc_id', dto.apc_id)
      .maybeSingle();

    if (existing) {
      throw new BadRequestException('APC ID is already registered.');
    }

    // Hash password
    const password_hash = await bcrypt.hash(dto.password, 10);

    // Insert new user with status = pending
    const { data, error } = await supabase
      .from('users')
      .insert({
        full_name: dto.full_name,
        apc_id: dto.apc_id,
        password_hash,
        role: dto.role,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      throw new BadRequestException(error.message);
    }

    return {
      message: 'Registration submitted. Please wait for admin approval.',
      user: {
        id: data.id,
        full_name: data.full_name,
        apc_id: data.apc_id,
        role: data.role,
        status: data.status,
      },
    };
  }

  async login(dto: LoginDto) {
    const supabase = this.supabaseService.getClient();

    // Find user by APC ID
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('apc_id', dto.apc_id)
      .maybeSingle();

    if (error || !user) {
      throw new UnauthorizedException('Invalid APC ID or password.');
    }

    // Check password
    const passwordValid = await bcrypt.compare(dto.password, user.password_hash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid APC ID or password.');
    }

    // Check status
    if (user.status === 'pending') {
      throw new UnauthorizedException(
        'Your account is pending approval by the Head Admin.',
      );
    }

    if (user.status === 'rejected') {
      throw new UnauthorizedException(
        `Your account was rejected. Reason: ${user.rejected_reason || 'Not specified'}`,
      );
    }

    if (user.status !== 'approved') {
      throw new UnauthorizedException('Account is not active.');
    }

    // Generate JWT
    const payload = {
      sub: user.id,
      apc_id: user.apc_id,
      role: user.role,
    };

    const token = this.jwtService.sign(payload);

    return {
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        apc_id: user.apc_id,
        role: user.role,
        status: user.status,
      },
    };
  }

  async me(userId: string) {
    const supabase = this.supabaseService.getClient();

    const { data: user, error } = await supabase
      .from('users')
      .select('id, full_name, apc_id, role, status, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (error || !user) {
      throw new UnauthorizedException('User not found.');
    }

    return user;
  }
}
