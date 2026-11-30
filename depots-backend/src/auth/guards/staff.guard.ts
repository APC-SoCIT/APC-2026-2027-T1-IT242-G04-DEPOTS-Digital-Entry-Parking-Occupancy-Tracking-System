import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

@Injectable()
export class StaffGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !['guard', 'bmo_user', 'bmo_admin'].includes(user.user_type)) {
      throw new ForbiddenException(
        'Only Guard, BMO User, or BMO Admin can perform this action.',
      );
    }

    return true;
  }
}