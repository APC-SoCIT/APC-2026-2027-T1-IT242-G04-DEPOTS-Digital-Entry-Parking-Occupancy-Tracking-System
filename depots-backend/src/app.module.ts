import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SupabaseModule } from './supabase/supabase.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { ReportsModule } from './reports/reports.module';
import { RfidModule } from './rfid/rfid.module';
import { SlotsModule } from './slots/slots.module';
import { VisitorsModule } from './visitors/visitors.module';
import { GateModule } from './gate/gate.module';
import { LogsModule } from './logs/logs.module';
import { VehicleInfoModule } from './vehicle-info/vehicle-info.module';
import { MqttModule } from './mqtt/mqtt.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SupabaseModule,
    AuthModule,
    UsersModule,
    VehiclesModule,
    ReportsModule,
    RfidModule,
    SlotsModule,
    VisitorsModule,
    GateModule,
    LogsModule,
    VehicleInfoModule,
    MqttModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}