
import { Injectable } from '@nestjs/common';
import { ProcessService } from '../process/process.service';
import { ProcessState } from '../process/enums';
import { MemoryService } from '../memory/memory.service';
import { FileSystemService } from '../file-system/file-system.service';

export interface AlertaSistema {
  tipo: string;
  severidad: 'WARNING' | 'CRITICAL' | 'INFO';
  mensaje: string;
  detectadoEn: string;
  pid?: number;
  tiempoBloqueado?: number;
}

@Injectable()
export class AlertsService {
  private readonly LIMITE_BLOQUEO_SEGUNDOS = 60;

  constructor(
    private readonly processService: ProcessService,
    private readonly memoryService: MemoryService,
    private readonly fileSystemService: FileSystemService,
  ) {}

  async findAll(): Promise<AlertaSistema[]> {
    const procesos = await this.processService.findAll();
    const ahora = Date.now();
    const detectadoEn = new Date(ahora).toISOString();

    const alertas: AlertaSistema[] = [];

    // Alertas de procesos bloqueados y sospechosos
    for (const proceso of procesos ?? []) {

      // Detectar procesos sospechosos
      if (proceso.state === 'SUSPICIOUS') {
        alertas.push({
          tipo: 'PROCESO_SOSPECHOSO',
          severidad: 'WARNING',
          pid: proceso.pid,
          mensaje: `El proceso ${proceso.pid} se encuentra en estado SUSPICIOUS.`,
          detectadoEn,
        });
      }

      // Detectar procesos bloqueados durante más de 60 segundos
      if (
        proceso.state !== ProcessState.BLOCKED ||
        !proceso.blockedAt
      ) {
        continue;
      }

      const segundosBloqueado = Math.floor(
        (ahora - new Date(proceso.blockedAt).getTime()) / 1000,
      );

      if (
        !Number.isFinite(segundosBloqueado) ||
        segundosBloqueado <= this.LIMITE_BLOQUEO_SEGUNDOS
      ) {
        continue;
      }

      alertas.push({
        tipo: 'PROCESO_BLOQUEADO',
        severidad: 'WARNING',
        pid: proceso.pid,
        mensaje: `El proceso ${proceso.pid} lleva ${segundosBloqueado} segundos bloqueado`,
        tiempoBloqueado: segundosBloqueado,
        detectadoEn,
      });
    }

    // Alertas de memoria
    const alertasMemoria = this.memoryService.detectarAlertas();

    for (const alerta of alertasMemoria) {
      alertas.push({
        tipo: alerta.tipo.toUpperCase(),
        severidad: alerta.severidad === 'alta' ? 'CRITICAL' : 'WARNING',
        mensaje: alerta.mensaje,
        detectadoEn,
      });
    }

    // Alertas del sistema de archivos
    const alertasArchivos = this.fileSystemService.detectarAlertas();

    for (const alerta of alertasArchivos) {
      alertas.push({
        tipo: alerta.tipo.toUpperCase(),
        severidad: alerta.severidad === 'alta' ? 'CRITICAL' : 'WARNING',
        mensaje: alerta.mensaje,
        detectadoEn,
      });
    }

    return alertas;
  }
}
