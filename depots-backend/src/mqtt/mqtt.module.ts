import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MqttService } from './mqtt.service';
import { SupabaseModule } from '../supabase/supabase.module';
import { SlotsModule } from '../slots/slots.module';

@Module({
  imports: [
    ConfigModule,
    SupabaseModule,
    forwardRef(() => SlotsModule),
  ],
  providers: [MqttService],
  exports: [MqttService],
})
export class MqttModule {}