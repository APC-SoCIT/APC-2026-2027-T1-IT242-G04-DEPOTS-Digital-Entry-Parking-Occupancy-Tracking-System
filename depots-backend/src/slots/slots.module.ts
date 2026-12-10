import { Module, forwardRef } from '@nestjs/common';
import { SlotsService } from './slots.service';
import { SlotsController } from './slots.controller';
import { SupabaseModule } from '../supabase/supabase.module';
import { MqttModule } from '../mqtt/mqtt.module';

@Module({
  imports: [
    SupabaseModule,
    forwardRef(() => MqttModule),
  ],
  controllers: [SlotsController],
  providers: [SlotsService],
  exports: [SlotsService],
})
export class SlotsModule {}