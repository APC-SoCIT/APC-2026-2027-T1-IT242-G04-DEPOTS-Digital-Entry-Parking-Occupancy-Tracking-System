import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { RfidService } from './rfid.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('rfid')
@UseGuards(JwtAuthGuard)
export class RfidController {
  constructor(private rfidService: RfidService) {}

  @Post('bind')
  async bindCard(
    @Body('registeredUserId') registeredUserId: string,
    @Body('cardUid') cardUid: string,
  ) {
    if (!registeredUserId || !cardUid) {
      throw new Error('Missing registeredUserId or cardUid');
    }
    return this.rfidService.bindCard(registeredUserId, cardUid);
  }
}