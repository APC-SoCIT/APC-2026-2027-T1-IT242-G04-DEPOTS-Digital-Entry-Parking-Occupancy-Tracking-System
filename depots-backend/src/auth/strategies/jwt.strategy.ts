import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../../supabase/supabase.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private supabaseService: SupabaseService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'default_secret',
    });
  }

  async validate(payload: any) {
    const supabase = this.supabaseService.getClient();

    // Re-check the account on every request so deactivated users
    // are blocked even if their token has not expired yet.
    const { data: user, error } = await supabase
      .from('system_users')
      .select('id, apc_id, user_type, status')
      .eq('id', payload.sub)
      .maybeSingle();

    if (error || !user) {
      throw new UnauthorizedException('User not found.');
    }

    if (user.status !== 'approved') {
      throw new UnauthorizedException('Your account is not active.');
    }

    return {
      userId: user.id,
      apc_id: user.apc_id,
      user_type: user.user_type,
    };
  }
}