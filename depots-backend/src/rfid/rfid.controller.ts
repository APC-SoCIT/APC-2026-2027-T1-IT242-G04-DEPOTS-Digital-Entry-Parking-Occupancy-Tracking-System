import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { RfidService } from './rfid.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('rfid')
export class RfidController {
  constructor(private rfidService: RfidService) {}

  @Get('unassigned-vehicles')
  @UseGuards(JwtAuthGuard)
  async getUnassignedVehicles() {
    return this.rfidService.getUnassignedVehicles();
  }

  @Post('bind-vehicle')
  @UseGuards(JwtAuthGuard)
  async bindVehicle(
    @Body('vehicleId') vehicleId: string,
    @Body('cardUid') cardUid: string,
  ) {
    if (!vehicleId || !cardUid) throw new Error('Missing vehicleId or cardUid');
    return this.rfidService.bindVehicleCard(vehicleId, cardUid);
  }

  @Post('bind')
  @UseGuards(JwtAuthGuard)
  async bindCard(
    @Body('registeredUserId') registeredUserId: string,
    @Body('cardUid') cardUid: string,
  ) {
    if (!registeredUserId || !cardUid) throw new Error('Missing registeredUserId or cardUid');
    return this.rfidService.bindCard(registeredUserId, cardUid);
  }

  @Post('gate-tap')
  async gateTap(@Body('cardUid') cardUid: string) {
    if (!cardUid) throw new Error('Missing cardUid');
    return this.rfidService.processGateTap(cardUid);
  }
}