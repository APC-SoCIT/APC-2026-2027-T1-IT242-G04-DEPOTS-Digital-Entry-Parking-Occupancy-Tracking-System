import { Controller, Get, Param, Req, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { VehicleInfoService } from './vehicle-info.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('vehicle-info')
@UseGuards(JwtAuthGuard)
export class VehicleInfoController {
  constructor(private vehicleInfoService: VehicleInfoService) {}

  @Get(':id')
  async getDetails(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: any,
  ) {
    return this.vehicleInfoService.getVehicleDetails(id, req.user);
  }
}