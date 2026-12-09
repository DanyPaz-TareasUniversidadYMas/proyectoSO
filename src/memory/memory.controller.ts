import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { MemoryService, type AlgoritmoMemoria } from './memory.service';

@Controller('memoria')
export class MemoryController {
  constructor(private readonly memoryService: MemoryService) {}

  
  @Get()
  obtener(@Query('algoritmo') algoritmo?: string) {
    if (
      algoritmo !== undefined &&
      algoritmo !== 'primer_ajuste' &&
      algoritmo !== 'mejor_ajuste'
    ) {
      throw new BadRequestException(
        'algoritmo debe ser "primer_ajuste" o "mejor_ajuste"',
      );
    }
    return this.memoryService.obtenerEstado(
      algoritmo as AlgoritmoMemoria | undefined,
    );
  }
}