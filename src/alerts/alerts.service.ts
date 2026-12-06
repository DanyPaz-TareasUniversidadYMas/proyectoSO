import { Injectable } from '@nestjs/common';
import { ProcessService } from '../process/process.service';
import { ProcessState } from '../process/enums';

@Injectable()
export class AlertsService {
  private readonly LIMITE_BLOQUEO_SEGUNDOS = 60;

  constructor(
    private readonly processService: ProcessService,
  ) {}

  async findAll() {
    const procesos = await this.processService.findAll();
    const alertas = [];
    const ahora = Date.now();

    for (const proceso of procesos ?? []) {
      if (
        proceso.state !== ProcessState.BLOCKED ||
        !proceso.blockedAt
      ) {
        continue;
      }

      const segundosBloqueado = Math.floor(
        (ahora - new Date(proceso.blockedAt).getTime()) / 1000,
      );

      if (segundosBloqueado > this.LIMITE_BLOQUEO_SEGUNDOS) {
        alertas.push({
          tipo: 'PROCESO_BLOQUEADO',
          severidad: 'WARNING',
          pid: proceso.pid,
          mensaje: `El proceso ${proceso.pid} lleva ${segundosBloqueado} segundos bloqueado`,
          tiempoBloqueado: segundosBloqueado,
          detectadoEn: new Date().toISOString(),
        });
      }
    }

    return alertas;
  }
}