import { Controller, Get, Post, Body, UseGuards, Req } from '@nestjs/common';
import { GateService } from './gate.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { StaffGuard } from '../auth/guards/staff.guard';
import { ExitDto } from './dto/exit.dto';
import { EmergencyOverrideDto } from './dto/emergency-override.dto';

@Controller('gate')
@UseGuards(JwtAuthGuard, StaffGuard)
export class GateController {
  constructor(private gateService: GateService) {}

  @Post('exit')
  async exit(@Body() dto: ExitDto, @Req() req: any) {
    return this.gateService.processExit(dto.identifier, req.user.userId);
  }

  @Post('emergency-override')
  async emergencyOverride(@Body() dto: EmergencyOverrideDto, @Req() req: any) {
    return this.gateService.emergencyOverride(dto, req.user.userId);
  }

  @Get('barrier-state')
  async barrierState() {
    return this.gateService.getBarrierState();
  }
}