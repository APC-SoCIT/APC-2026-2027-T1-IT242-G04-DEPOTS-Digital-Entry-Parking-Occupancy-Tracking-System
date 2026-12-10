import { Module } from '@nestjs/common';
import { RfidController } from './rfid.controller';
import { RfidService } from './rfid.service';
import { SupabaseModule } from '../supabase/supabase.module';
import { MqttModule } from '../mqtt/mqtt.module';

@Module({
  imports: [SupabaseModule, MqttModule],
  controllers: [RfidController],
  providers: [RfidService],
  exports: [RfidService],
})
export class RfidModule {}