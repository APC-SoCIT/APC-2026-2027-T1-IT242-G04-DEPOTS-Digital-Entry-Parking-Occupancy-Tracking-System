import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

@Injectable()
export class HeadAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || user.user_type !== 'bmo_admin') {
      throw new ForbiddenException('Only BMO Admin can perform this action.');
    }

    return true;
  }
}
