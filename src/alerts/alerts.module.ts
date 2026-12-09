
import { Module } from '@nestjs/common';
import { AlertsService } from './alerts.service';
import { AlertsController } from './alerts.controller';
import { ProcessModule } from '../process/process.module';
import { MemoryModule } from '../memory/memory.module';
import { FileSystemModule } from '../file-system/file-system.module';

@Module({
  imports: [
    ProcessModule,
    MemoryModule,
    FileSystemModule,
  ],
  controllers: [AlertsController],
  providers: [AlertsService],
})
export class AlertsModule {}
