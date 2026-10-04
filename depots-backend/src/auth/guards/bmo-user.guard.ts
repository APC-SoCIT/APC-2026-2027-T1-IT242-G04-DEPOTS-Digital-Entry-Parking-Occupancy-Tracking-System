import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

@Injectable()
export class BmoUserGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !['bmo_user', 'bmo_admin'].includes(user.user_type)) {
      throw new ForbiddenException(
        'Only BMO User or BMO Admin can perform this action.',
      );
    }

    return true;
  }
}
