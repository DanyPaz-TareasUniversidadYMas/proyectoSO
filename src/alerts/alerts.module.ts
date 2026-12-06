import { Module } from '@nestjs/common';
import { AlertsService } from './alerts.service';
import { AlertsController } from './alerts.controller';
import { ProcessModule } from '../process/process.module';

@Module({
  imports: [ProcessModule],
  controllers: [AlertsController],
  providers: [AlertsService],
})
export class AlertsModule {}