import { Injectable, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import PDFDocument from 'pdfkit';

const one = (value: any) => (Array.isArray(value) ? value[0] : value) || null;

// Local (Philippine) time, e.g. "2026-12-01 14:30:00"
const fmt = (value: string | null) => {
  if (!value) return '';
  return new Date(value).toLocaleString('sv-SE', { timeZone: 'Asia/Manila' });
};

// Escape a CSV cell, and neutralize spreadsheet formulas
const csvCell = (value: any) => {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

@Injectable()
export class ReportsService {
  constructor(private supabaseService: SupabaseService) {}

  // Fetch logs from Supabase, with driver and plate details
  async getLogs(startDate: string, endDate: string) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from('parking_logs')
      .select(`
        id,
        user_id,
        vehicle_id,
        visitor_id,
        entry_time,
        exit_time,
        status,
        gate_id,
        vehicles ( plate_number, vehicle_type ),
        system_users ( full_name ),
        visitors ( name, plate_number )
      `)
      .gte('entry_time', startDate)
      .lte('entry_time', endDate)
      .order('entry_time', { ascending: true });

    if (error) throw new BadRequestException(error.message);

    return (data || []).map((log: any) => {
      const vehicle = one(log.vehicles);
      const user = one(log.system_users);
      const visitor = one(log.visitors);

      return {
        id: log.id,
        user_id: log.user_id,
        vehicle_id: log.vehicle_id,
        entry_time: log.entry_time,
        exit_time: log.exit_time,
        status: log.status,
        gate_id: log.gate_id || 'GATE-1',
        is_visitor: !!log.visitor_id,
        driver_name: visitor ? `${visitor.name} (Visitor)` : user ? user.full_name : 'Unknown',
        plate_number: vehicle ? vehicle.plate_number : visitor ? visitor.plate_number : 'No Vehicle',
        vehicle_type: vehicle ? vehicle.vehicle_type : 'N/A',
      };
    });
  }

  // Generate CSV
  async generateCSV(startDate: string, endDate: string): Promise<string> {
    const logs = await this.getLogs(startDate, endDate);
    if (logs.length === 0) return 'No records found';

    const headers = 'Log ID,Driver,Plate Number,Vehicle Type,Entry Time,Exit Time,Status,Gate ID\n';
    const rows = logs
      .map((log) =>
        [
          log.id,
          log.driver_name,
          log.plate_number,
          log.vehicle_type,
          fmt(log.entry_time),
          log.exit_time ? fmt(log.exit_time) : 'Still inside',
          log.status,
          log.gate_id,
        ]
          .map(csvCell)
          .join(','),
      )
      .join('\n');

    return headers + rows;
  }

  // Generate PDF
  async generatePDF(startDate: string, endDate: string): Promise<Buffer> {
    const logs = await this.getLogs(startDate, endDate);

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      const cols = [
        { label: 'Entry Time', x: 40, w: 100 },
        { label: 'Exit Time', x: 145, w: 100 },
        { label: 'Driver', x: 250, w: 120 },
        { label: 'Plate', x: 375, w: 70 },
        { label: 'Status', x: 450, w: 50 },
        { label: 'Gate', x: 505, w: 50 },
      ];

      const drawHeader = () => {
        const y = doc.y;
        doc.font('Helvetica-Bold').fontSize(8);
        cols.forEach((c) => doc.text(c.label, c.x, y, { width: c.w, height: 10 }));
        doc.moveTo(40, y + 12).lineTo(555, y + 12).stroke();
        doc.y = y + 18;
        doc.font('Helvetica').fontSize(8);
      };

      // Title
      doc.font('Helvetica-Bold').fontSize(18).text('DEPOTS Parking Logbook', { align: 'center' });
      doc.font('Helvetica').fontSize(11).text(`Period: ${startDate} to ${endDate}`, { align: 'center' });
      doc.fontSize(9).text(`Total records: ${logs.length}`, { align: 'center' });
      doc.moveDown();

      drawHeader();

      if (logs.length === 0) {
        doc.text('No records found.', 40, doc.y);
      }

      logs.forEach((log) => {
        if (doc.y > 760) {
          doc.addPage();
          drawHeader();
        }

        const y = doc.y;
        const values = [
          fmt(log.entry_time),
          log.exit_time ? fmt(log.exit_time) : 'Still inside',
          log.driver_name,
          log.plate_number,
          log.status,
          log.gate_id,
        ];

        cols.forEach((c, i) =>
          doc.text(String(values[i] ?? ''), c.x, y, { width: c.w, height: 10, ellipsis: true }),
        );
        doc.y = y + 14;
      });

      doc.end();
    });
  }
}