import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { HeadAdminGuard } from '../auth/guards/head-admin.guard';
import { RejectDto } from './dto/reject.dto';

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

  @Patch(':id/approve')
  async approveUser(@Param('id') id: string, @Req() req: any) {
    return this.usersService.approveUser(id, req.user.userId);
  }

  @Patch(':id/reject')
  async rejectUser(@Param('id') id: string, @Body() dto: RejectDto) {
    return this.usersService.rejectUser(id, dto.reason || 'Rejected by admin');
  }
}
