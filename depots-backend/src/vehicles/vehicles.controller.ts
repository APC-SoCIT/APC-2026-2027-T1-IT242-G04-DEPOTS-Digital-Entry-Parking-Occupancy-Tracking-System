import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { VehiclesService } from './vehicles.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BmoUserGuard } from '../auth/guards/bmo-user.guard';

@Controller('vehicles')
@UseGuards(JwtAuthGuard)
export class VehiclesController {
  constructor(private vehiclesService: VehiclesService) {}

  // Register a vehicle with OR/CR file upload
  @Post('register')
  @UseInterceptors(FileInterceptor('or_cr_file'))
  async register(
    @Req() req: any,
    @Body() body: any,
    @UploadedFile() orCrFile: any,
  ) {
    if (!body.plate_number) {
      throw new BadRequestException('Plate number is required.');
    }

    if (!body.vehicle_type) {
      throw new BadRequestException('Vehicle type is required.');
    }

    if (!orCrFile) {
      throw new BadRequestException('OR/CR document is required.');
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(orCrFile.mimetype)) {
      throw new BadRequestException(
        'Invalid file type. Only PDF, JPG, and PNG are allowed.',
      );
    }

    const maxSize = 10 * 1024 * 1024;
    if (orCrFile.size > maxSize) {
      throw new BadRequestException('File size exceeds 10MB limit.');
    }

    return this.vehiclesService.register(
      req.user.userId,
      {
        plate_number: body.plate_number,
        vehicle_type: body.vehicle_type,
        or_cr_number: body.or_cr_number || null,
        school_year: body.school_year || null,
      },
      orCrFile,
    );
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

  // Reject vehicle with reason and remarks (BMO User only)
  @UseGuards(BmoUserGuard)
  @Patch(':id/reject')
  async reject(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    // req.user.userId is the BMO User making the rejection
    return this.vehiclesService.rejectVehicle(id, req.user.userId, body.reason, body.remarks);
  }

  // Edit/Update vehicle (Registered User only - Pending or Rejected status)
  @Patch(':id/edit')
  @UseInterceptors(FileInterceptor('or_cr_file'))
  async updateVehicle(
    @Param('id') id: string,
    @Body() body: any,
    @Req() req: any,
    @UploadedFile() orCrFile?: any,
  ) {
    if (orCrFile) {
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
      if (!allowedTypes.includes(orCrFile.mimetype)) {
        throw new BadRequestException('Invalid file type. Only PDF, JPG, and PNG are allowed.');
      }
      const maxSize = 10 * 1024 * 1024;
      if (orCrFile.size > maxSize) {
        throw new BadRequestException('File size exceeds 10MB limit.');
      }
    }
    return this.vehiclesService.updateVehicle(id, req.user.userId, body, orCrFile);
  }
}