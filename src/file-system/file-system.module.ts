import { Module } from '@nestjs/common';
import { FileSystemController } from './file-system.controller';
import { FileSystemService } from './file-system.service';

@Module({
  controllers: [FileSystemController],
  providers: [FileSystemService],
  exports: [FileSystemService], // para que el módulo de alertas lo inyecte
})
export class FileSystemModule {}