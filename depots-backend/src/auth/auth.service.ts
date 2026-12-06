import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { SupabaseService } from '../supabase/supabase.service';
import { LoginDto } from './dto/login.dto';

const MAX_FAILED_LOGIN_ATTEMPTS = 8;
const LOCKOUT_DURATION_MS = 2 * 60 * 1000; // 2 minutes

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

  private throwTooManyAttempts(retryAfterSeconds: number): never {
    const safeSeconds = Math.max(1, Math.ceil(retryAfterSeconds));
    throw new HttpException(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message: `Too many failed login attempts. Please try again in ${safeSeconds} seconds.`,
        retry_after: safeSeconds,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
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

    const nowMs = Date.now();
    if (user.lockout_until) {
      const lockoutUntilMs = new Date(user.lockout_until).getTime();
      if (lockoutUntilMs > nowMs) {
        const remainingSeconds = Math.ceil((lockoutUntilMs - nowMs) / 1000);
        this.throwTooManyAttempts(remainingSeconds);
      }
    }

    if (!user.password_hash) {
      throw new UnauthorizedException('Account has no password set.');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.password_hash);
    if (!passwordValid) {
      const currentAttempts =
        user.lockout_until && new Date(user.lockout_until).getTime() <= nowMs
          ? 0
          : Number(user.failed_login_attempts || 0);
      const nextAttempts = currentAttempts + 1;

      if (nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
        const lockoutUntilIso = new Date(nowMs + LOCKOUT_DURATION_MS).toISOString();
        await supabase
          .from('system_users')
          .update({
            failed_login_attempts: 0,
            lockout_until: lockoutUntilIso,
          })
          .eq('id', user.id);

        this.throwTooManyAttempts(LOCKOUT_DURATION_MS / 1000);
      }

      await supabase
        .from('system_users')
        .update({
          failed_login_attempts: nextAttempts,
          lockout_until: null,
        })
        .eq('id', user.id);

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

    // Reset lockout counters and record the login time
    await supabase
      .from('system_users')
      .update({
        failed_login_attempts: 0,
        lockout_until: null,
        last_login_at: new Date().toISOString(),
      })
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