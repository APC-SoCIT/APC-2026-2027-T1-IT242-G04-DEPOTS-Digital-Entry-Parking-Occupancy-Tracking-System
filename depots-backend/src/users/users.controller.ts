import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { HeadAdminGuard } from '../auth/guards/head-admin.guard';
import { RejectDto } from './dto/reject.dto';
import { ApproveDto } from './dto/approve.dto';
import { DeactivateDto } from './dto/deactivate.dto';

@Controller('users')
@UseGuards(JwtAuthGuard, HeadAdminGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('pending')
  async getPending() {
    return this.usersService.getPending();
  }

  @Get('approved')
  async getApproved() {
    return this.usersService.getApproved();
  }

  @Get('inactive')
  async getInactive() {
    return this.usersService.getInactive();
  }

  @Patch(':id/approve')
  async approveUser(
    @Param('id') id: string,
    @Body() dto: ApproveDto,
    @Req() req: any,
  ) {
    if (!dto.role) {
      throw new BadRequestException('Role is required when approving an account.');
    }

    const allowedRoles = ['student', 'faculty', 'staff', 'guard', 'bmo_user'];
    if (!allowedRoles.includes(dto.role)) {
      throw new BadRequestException(
        `Invalid role. Must be one of: ${allowedRoles.join(', ')}`,
      );
    }

    return this.usersService.approveUser(id, req.user.userId, dto.role);
  }

  @Patch(':id/reject')
  async rejectUser(@Param('id') id: string, @Body() dto: RejectDto) {
    return this.usersService.rejectUser(id, dto.reason || 'Rejected by admin');
  }

  @Patch(':id/deactivate')
  async deactivateUser(
    @Param('id') id: string,
    @Body() dto: DeactivateDto,
    @Req() req: any,
  ) {
    return this.usersService.deactivateUser(id, req.user.userId, dto);
  }

  @Patch(':id/reactivate')
  async reactivateUser(@Param('id') id: string) {
    return this.usersService.reactivateUser(id);
  }
}