import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService implements OnModuleInit {
  private supabaseClient: SupabaseClient;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    const supabaseKey = this.configService.get<string>('SUPABASE_SECRET_KEY');

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase credentials in .env');
    }

    this.supabaseClient = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    console.log('✅ Supabase client initialized');
  }

  getClient(): SupabaseClient {
    return this.supabaseClient;
  }

  /**
   * Upload a file to a Supabase Storage bucket.
   * Returns the public URL of the uploaded file.
   *
   * @param bucket  - The storage bucket name (e.g., 'apc-ids', 'or-cr-documents')
   * @param path    - The file path inside the bucket (e.g., 'APC-2024-001/file.pdf')
   * @param file    - The file object from Multer (has .buffer and .mimetype)
   * @returns       - The public URL of the uploaded file
   */
  async uploadFile(
    bucket: string,
    path: string,
    file: any,
  ): Promise<string> {
    const { error: uploadError } = await this.supabaseClient.storage
      .from(bucket)
      .upload(path, file.buffer, {
        contentType: file.mimetype,
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`File upload failed: ${uploadError.message}`);
    }

    const { data: urlData } = this.supabaseClient.storage
      .from(bucket)
      .getPublicUrl(path);

    return urlData.publicUrl;
  }
}