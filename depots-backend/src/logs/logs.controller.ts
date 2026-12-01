import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { LogsService } from './logs.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BmoUserGuard } from '../auth/guards/bmo-user.guard';

@Controller('logs')
@UseGuards(JwtAuthGuard, BmoUserGuard)
export class LogsController {
  constructor(private logsService: LogsService) {}

  @Get()
  async getLogs(
    @Query('search') search?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('page') page?: string,
  ) {
    return this.logsService.getLogs({ search, from, to, page });
  }
}