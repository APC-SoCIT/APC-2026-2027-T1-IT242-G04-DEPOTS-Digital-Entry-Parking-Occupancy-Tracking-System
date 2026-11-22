import { Injectable, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import PDFDocument from 'pdfkit';

@Injectable()
export class ReportsService {
  constructor(private supabaseService: SupabaseService) {}

  // Fetch logs from Supabase
  async getLogs(startDate: string, endDate: string) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from('parking_logs')
      .select('*')
      .gte('entry_time', startDate)
      .lte('entry_time', endDate)
      .order('entry_time', { ascending: true });

    if (error) throw new BadRequestException(error.message);
    return data || [];
  }

  // Generate CSV
  async generateCSV(startDate: string, endDate: string): Promise<string> {
    const logs = await this.getLogs(startDate, endDate);
    if (logs.length === 0) return 'No records found';

    const headers = 'Log ID,User ID,Vehicle ID,Entry Time,Exit Time,Status\n';
    const rows = logs.map(log => 
      `${log.id},${log.registered_user_id},${log.vehicle_id},${log.entry_time},${log.exit_time || 'N/A'},${log.status}`
    ).join('\n');

    return headers + rows;
  }

  // Generate PDF
  async generatePDF(startDate: string, endDate: string): Promise<Buffer> {
    const logs = await this.getLogs(startDate, endDate);
    
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      // Header
      doc.fontSize(18).text('DEPOTS Parking Logbook', { align: 'center' });
      doc.fontSize(12).text(`Period: ${startDate} to ${endDate}`, { align: 'center' });
      doc.moveDown();

      // Table Headers
      doc.fontSize(10).text('Date/Time', 50, doc.y, { continued: true, width: 150 });
      doc.text('User ID', 200, doc.y, { continued: true, width: 150 });
      doc.text('Status', 350, doc.y);
      doc.moveDown(0.5);
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(0.5);

      // Table Rows
      logs.forEach(log => {
        doc.fontSize(9).text(new Date(log.entry_time).toLocaleString(), 50, doc.y, { continued: true, width: 150 });
        doc.text(log.registered_user_id || 'Visitor', 200, doc.y, { continued: true, width: 150 });
        doc.text(log.status, 350, doc.y);
        doc.moveDown(0.5);
      });

      doc.end();
    });
  }
}