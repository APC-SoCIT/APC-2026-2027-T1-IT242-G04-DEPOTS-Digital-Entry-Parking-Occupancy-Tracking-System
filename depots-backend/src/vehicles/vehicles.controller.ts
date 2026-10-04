import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { RegisterVehicleDto } from './dto/register-vehicle.dto';
import { RejectVehicleDto } from './dto/reject-vehicle.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BmoUserGuard } from '../auth/guards/bmo-user.guard';

@Controller('vehicles')
@UseGuards(JwtAuthGuard)
export class VehiclesController {
  constructor(private vehiclesService: VehiclesService) {}

  // Register a vehicle (Student/Faculty/Staff)
  @Post('register')
  async register(@Req() req: any, @Body() dto: RegisterVehicleDto) {
    return this.vehiclesService.register(req.user.userId, dto);
  }

  // Get my vehicles
  @Get('my-vehicles')
  async getMyVehicles(@Req() req: any) {
    return this.vehiclesService.getMyVehicles(req.user.userId);
  }

  // Get pending vehicles (BMO User only)
  @UseGuards(BmoUserGuard)
  @Get('pending')
  async getPending() {
    return this.vehiclesService.getPendingVehicles();
  }

  // Approve vehicle (BMO User only)
  @UseGuards(BmoUserGuard)
  @Patch(':id/approve')
  async approve(@Param('id') id: string, @Req() req: any) {
    return this.vehiclesService.approveVehicle(id, req.user.userId);
  }

  // Reject vehicle (BMO User only)
  @UseGuards(BmoUserGuard)
  @Patch(':id/reject')
  async reject(@Param('id') id: string, @Body() dto: RejectVehicleDto) {
    return this.vehiclesService.rejectVehicle(id, dto.reason || '');
  }
}
