import { Module } from '@nestjs/common';
import { VehicleInfoService } from './vehicle-info.service';
import { VehicleInfoController } from './vehicle-info.controller';

@Module({
  controllers: [VehicleInfoController],
  providers: [VehicleInfoService],
})
export class VehicleInfoModule {}