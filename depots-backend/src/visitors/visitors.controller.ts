import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
  ParseUUIDPipe,
} from '@nestjs/common';
import { VisitorsService } from './visitors.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { StaffGuard } from '../auth/guards/staff.guard';
import { CreateVisitorDto } from './dto/create-visitor.dto';

@Controller('visitors')
@UseGuards(JwtAuthGuard, StaffGuard)
export class VisitorsController {
  constructor(private visitorsService: VisitorsService) {}

  @Post()
  async create(@Body() dto: CreateVisitorDto, @Req() req: any) {
    return this.visitorsService.createVisitor(dto, req.user.userId);
  }

  @Get()
  async getRecent() {
    return this.visitorsService.getRecent();
  }

  @Patch(':id/return')
  async returnCard(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: any,
  ) {
    return this.visitorsService.returnCard(id, req.user.userId);
  }
}