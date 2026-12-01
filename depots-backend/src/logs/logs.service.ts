import { Injectable, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

const PAGE_SIZE = 50;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
// The campus is in the Philippines (UTC+8), so a "day" runs 00:00 to 23:59 local time
const TZ_OFFSET = '+08:00';

@Injectable()
export class LogsService {
  constructor(private supabaseService: SupabaseService) {}

  async getLogs(params: { search?: string; from?: string; to?: string; page?: string }) {
    const supabase = this.supabaseService.getClient();

    // Plate search: letters and numbers only (so spaces and dashes never matter)
    const search = String(params.search ?? '')
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase();
    if (search.length > 20) {
      throw new BadRequestException('Plate search is too long.');
    }

    const from = String(params.from ?? '').trim();
    const to = String(params.to ?? '').trim();

    if (from && (!DATE_PATTERN.test(from) || Number.isNaN(Date.parse(from)))) {
      throw new BadRequestException('Start date must be a valid date (YYYY-MM-DD).');
    }
    if (to && (!DATE_PATTERN.test(to) || Number.isNaN(Date.parse(to)))) {
      throw new BadRequestException('End date must be a valid date (YYYY-MM-DD).');
    }
    if (from && to && from > to) {
      throw new BadRequestException('Start date must not be after the end date.');
    }

    const page = params.page ? Number(params.page) : 1;
    if (!Number.isInteger(page) || page < 1 || page > 100000) {
      throw new BadRequestException('Page must be a positive whole number.');
    }

    let query: any = supabase.from('vehicle_log_events').select('*', { count: 'exact' });

    if (search) query = query.ilike('plate_search', `%${search}%`);
    if (from) query = query.gte('event_time', `${from}T00:00:00${TZ_OFFSET}`);
    if (to) query = query.lte('event_time', `${to}T23:59:59.999${TZ_OFFSET}`);

    const start = (page - 1) * PAGE_SIZE;
    const { data, error, count } = await query
      .order('event_time', { ascending: false })
      .order('event_id', { ascending: false })
      .range(start, start + PAGE_SIZE - 1);

    if (error) {
      // Asking for a page past the end returns an out-of-range error
      if ((error as any).code === 'PGRST103') {
        return { logs: [], page, page_size: PAGE_SIZE, total: 0, total_pages: 1 };
      }
      throw new BadRequestException(error.message);
    }

    const total = count ?? 0;

    return {
      logs: data || [],
      page,
      page_size: PAGE_SIZE,
      total,
      total_pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    };
  }
}