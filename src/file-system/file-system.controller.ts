import { Controller, Get } from '@nestjs/common';
import { FileSystemService } from './file-system.service';

@Controller('archivos')
export class FileSystemController {
  constructor(private readonly fileSystemService: FileSystemService) {}

  // GET /archivos
  @Get()
  obtener() {
    return this.fileSystemService.obtenerEstado();
  }
}