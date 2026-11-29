import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
  ParseUUIDPipe,
} from '@nestjs/common';
import { SlotsService } from './slots.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { StaffGuard } from '../auth/guards/staff.guard';
import { MarkUnavailableDto } from './dto/mark-unavailable.dto';

@Controller('slots')
@UseGuards(JwtAuthGuard)
export class SlotsController {
  constructor(private slotsService: SlotsService) {}

  // Any logged-in user can view the slot map
  @Get()
  async getSlots() {
    return this.slotsService.getSlots();
  }

  // Only staff can change a slot
  @Patch(':id/unavailable')
  @UseGuards(StaffGuard)
  async markUnavailable(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: MarkUnavailableDto,
    @Req() req: any,
  ) {
    return this.slotsService.markUnavailable(id, req.user.userId, dto);
  }

  @Patch(':id/clear-override')
  @UseGuards(StaffGuard)
  async clearOverride(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: any,
  ) {
    return this.slotsService.clearOverride(id, req.user.userId);
  }
}