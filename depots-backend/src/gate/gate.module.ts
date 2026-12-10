import { Module } from '@nestjs/common';
import { GateController } from './gate.controller';
import { GateService } from './gate.service';
import { SupabaseModule } from '../supabase/supabase.module';
import { MqttModule } from '../mqtt/mqtt.module';

@Module({
  imports: [SupabaseModule, MqttModule],
  controllers: [GateController],
  providers: [GateService],
  exports: [GateService],
})
export class GateModule {}