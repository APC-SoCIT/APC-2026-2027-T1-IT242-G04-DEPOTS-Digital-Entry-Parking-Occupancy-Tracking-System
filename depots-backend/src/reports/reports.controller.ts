import { Controller, Post, Body, Res, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BmoUserGuard } from '../auth/guards/bmo-user.guard';
import { Response } from 'express';

@Controller('reports')
@UseGuards(JwtAuthGuard, BmoUserGuard) // <-- Guards restored
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Post('logbook')
  async generateLogbook(
    @Body() body: { start_date: string; end_date: string; format: 'pdf' | 'csv' },
    @Res() res: Response,
  ) {
    if (body.format === 'csv') {
      const csv = await this.reportsService.generateCSV(body.start_date, body.end_date);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=DEPOTS_Logbook.csv');
      return res.send(csv);
    } else {
      const pdf = await this.reportsService.generatePDF(body.start_date, body.end_date);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=DEPOTS_Logbook.pdf');
      return res.send(pdf);
    }
  }
}