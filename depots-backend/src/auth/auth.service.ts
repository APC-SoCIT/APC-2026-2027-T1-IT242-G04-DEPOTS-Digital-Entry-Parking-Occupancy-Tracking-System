import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { SupabaseService } from '../supabase/supabase.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private supabaseService: SupabaseService,
    private jwtService: JwtService,
  ) {}

  async register(
    dto: {
      full_name: string;
      apc_id: string;
      email?: string | null;
      password: string;
    },
    idFile: any,
  ) {
    // --- STRICT EMAIL DOMAIN VALIDATION ---
    if (!dto.email || !dto.email.endsWith('@apc.edu.ph')) {
      throw new BadRequestException('Only official APC emails (@apc.edu.ph) are allowed.');
    }
    // --------------------------------------

    const supabase = this.supabaseService.getClient();

    // Check if APC ID already exists
    const { data: existing } = await supabase
      .from('system_users')
      .select('id')
      .eq('apc_id', dto.apc_id)
      .maybeSingle();

    if (existing) {
      throw new BadRequestException('APC ID is already registered.');
    }

    // Upload APC ID file via the shared helper
    let idUrl: string | null = null;

    if (idFile) {
      const fileExt = idFile.originalname.split('.').pop();
      const fileName = `${dto.apc_id}-${Date.now()}.${fileExt}`;
      const filePath = `${dto.apc_id}/${fileName}`;

      idUrl = await this.supabaseService.uploadFile(
        'apc-ids',
        filePath,
        idFile,
      );
    }

    // Hash the password
    const password_hash = await bcrypt.hash(dto.password, 10);

    // Create account with status = pending (no user_type yet)
    const { data, error } = await supabase
      .from('system_users')
      .insert({
        full_name: dto.full_name,
        apc_id: dto.apc_id,
        email: dto.email,
        password_hash,
        user_type: null,
        status: 'pending',
        id_url: idUrl,
        approved_at: null,
      })
      .select()
      .single();

    if (error) throw new BadRequestException(error.message);

    return {
      message: 'Registration submitted. Awaiting BMO Admin approval.',
      user: {
        id: data.id,
        full_name: data.full_name,
        apc_id: data.apc_id,
        email: data.email,
        status: data.status,
      },
    };
  }

  async login(dto: LoginDto) {
    const supabase = this.supabaseService.getClient();

    const { data: user, error } = await supabase
      .from('system_users')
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
      throw new UnauthorizedException(
        'Your account is pending approval by the BMO Admin.',
      );
    }

    if (user.status === 'rejected') {
      throw new UnauthorizedException(
        `Your account was rejected. Reason: ${user.rejected_reason || 'Not specified'}`,
      );
    }

    if (user.status === 'inactive') {
      throw new UnauthorizedException(
        'Your account has been deactivated. Please contact the BMO Admin.',
      );
    }

    if (user.status !== 'approved') {
      throw new UnauthorizedException('Account is not active.');
    }

    // Record the login time (used by the admin dashboard)
    await supabase
      .from('system_users')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', user.id);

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
      .from('system_users')
      .select('id, full_name, apc_id, email, user_type, status, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (error || !user) throw new UnauthorizedException('User not found.');
    return user;
  }
}