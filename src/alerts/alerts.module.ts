import { Module } from '@nestjs/common';
import { AlertsService } from './alerts.service';
import { AlertsController } from './alerts.controller';
import { FileSystemModule } from '../file-system/file-system.module';
import { MemoryModule } from '../memory/memory.module';
import { ProcessModule } from '../process/process.module';

@Module({
  imports: [FileSystemModule, MemoryModule, ProcessModule],
  controllers: [AlertsController],
  providers: [AlertsService],
})
export class AlertsModule {}
