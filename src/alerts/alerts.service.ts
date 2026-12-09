import { Injectable } from '@nestjs/common';
import { FileSystemService } from '../file-system/file-system.service';
import { MemoryService } from '../memory/memory.service';
import { ProcessService } from '../process/process.service';
import { ProcessState } from '../process/enums/process-state.enum';

const UMBRAL_PROCESO_BLOQUEADO_MS = 5 * 60 * 1000;

export interface AlertaSistema {
  tipo: string;
  severidad: 'media' | 'alta';
  mensaje: string;
}

@Injectable()
export class AlertsService {
  constructor(
    private readonly memoryService: MemoryService,
    private readonly fileSystemService: FileSystemService,
    private readonly processService: ProcessService,
  ) {}

  async findAll(): Promise<AlertaSistema[]> {
    const processes = await this.processService.findAll();
    const alertasProceso = processes.flatMap((process) => {
      if (
        process.state !== ProcessState.BLOCKED ||
        process.blockedAt === null
      ) {
        return [];
      }

      const tiempoBloqueado =
        Date.now() - new Date(process.blockedAt).getTime();
      if (
        !Number.isFinite(tiempoBloqueado) ||
        tiempoBloqueado < UMBRAL_PROCESO_BLOQUEADO_MS
      ) {
        return [];
      }

      return [
        {
          tipo: 'proceso_bloqueado',
          severidad: 'media' as const,
          mensaje: `El proceso ${process.pid} lleva ${Math.floor(
            tiempoBloqueado / 60000,
          )} minutos bloqueado.`,
        },
      ];
    });

    return [
      ...alertasProceso,
      ...this.memoryService.detectarAlertas(),
      ...this.fileSystemService.detectarAlertas(),
    ];
  }
}
