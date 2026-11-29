import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateSchedulerDto } from './dto/create-scheduler.dto';
import { ProcessService } from '../process/process.service';

type Proceso = CreateSchedulerDto['procesos'][number];

@Injectable()
export class SchedulerService {

  constructor(
    private readonly processService: ProcessService,
  ) {}

  async obtenerProcesos() {
    const procesos = await this.processService.findAll();
    return procesos;
  }

  async planificarRegistrados(
      algoritmo: 'FCFS' | 'RR',
      quantum?: number,
    ) {
      const procesosBD = await this.processService.findAll();

      if (procesosBD.length === 0) {
        throw new BadRequestException(
          'No hay procesos registrados para planificar',
        );
      }

      const procesos = procesosBD.map((proceso) => ({
        pid: proceso.pid,
        rafaga: proceso.burstTime,
        tiempoLlegada: 0,
        prioridad: proceso.priority,
      }));

      return this.create({
        algoritmo,
        quantum,
        procesos,
      });
  }


  create(datos: CreateSchedulerDto) {
    if (!datos || !Array.isArray(datos.procesos) || !datos.procesos.length) {
      throw new BadRequestException('Debe proporcionar una lista de procesos');
    }

    const pids = new Set<number>();

    for (const proceso of datos.procesos) {
      if (
        !Number.isInteger(proceso.pid) ||
        !Number.isFinite(proceso.rafaga) ||
        proceso.rafaga <= 0 ||
        !Number.isFinite(proceso.tiempoLlegada) ||
        proceso.tiempoLlegada < 0
      ) {
        throw new BadRequestException('Los datos de los procesos no son válidos');
      }

      if (pids.has(proceso.pid)) {
        throw new BadRequestException('Los PID no pueden repetirse');
      }

      pids.add(proceso.pid);
    }
    
    if (datos.algoritmo === 'FCFS') {
      return this.fcfs(datos.procesos);
    }

    if (datos.algoritmo === 'RR') {
      if (!Number.isFinite(datos.quantum) || datos.quantum! <= 0) {
        throw new BadRequestException('El quantum debe ser mayor que cero');
      }

      return this.roundRobin(datos.procesos, datos.quantum!);
    }

    throw new BadRequestException('Algoritmo no válido. Use FCFS o RR');
  }

  private fcfs(procesos: Proceso[]) {
    const procesosOrdenados = [...procesos].sort(
      (a, b) => a.tiempoLlegada - b.tiempoLlegada
    );

    let tiempoActual = 0;

    const resultados = procesosOrdenados.map((proceso) => {
      const inicio = Math.max(tiempoActual, proceso.tiempoLlegada);
      const fin = inicio + proceso.rafaga;
      const espera = inicio - proceso.tiempoLlegada;
      const retorno = fin - proceso.tiempoLlegada;

      tiempoActual = fin;

      return {
        pid: proceso.pid,
        inicio,
        fin,
        espera,
        retorno
      };
    });

    const totalEspera = resultados.reduce(
      (total, proceso) => total + proceso.espera, 0
    );

    const totalRetorno = resultados.reduce(
      (total, proceso) => total + proceso.retorno, 0
    );

    return {
      algoritmo: 'FCFS',
      resultados,
      promedioEspera: totalEspera / resultados.length,
      promedioRetorno: totalRetorno / resultados.length
    };
  }

  private roundRobin(procesos: Proceso[], quantum: number) {
    const pendientes = procesos
      .map((proceso, indice) => ({
        ...proceso,
        restante: proceso.rafaga,
        indice
      }))
      .sort((a, b) =>
        a.tiempoLlegada - b.tiempoLlegada || a.indice - b.indice
      );

    const cola: typeof pendientes = [];
    const ordenEjecucion: {
      pid: number;
      inicio: number;
      fin: number;
    }[] = [];

    const resultados: {
      pid: number;
      espera: number;
      retorno: number;
    }[] = [];

    let tiempoActual = 0;
    let siguiente = 0;

    const agregarLlegadas = () => {
      while (
        siguiente < pendientes.length &&
        pendientes[siguiente].tiempoLlegada <= tiempoActual
      ) {
        cola.push(pendientes[siguiente]);
        siguiente++;
      }
    };

    while (resultados.length < pendientes.length) {
      if (cola.length === 0) {
        tiempoActual = Math.max(
          tiempoActual,
          pendientes[siguiente].tiempoLlegada
        );
        agregarLlegadas();
      }

      const proceso = cola.shift()!;
      const inicio = tiempoActual;
      const duracion = Math.min(quantum, proceso.restante);

      tiempoActual += duracion;
      proceso.restante -= duracion;

      ordenEjecucion.push({
        pid: proceso.pid,
        inicio,
        fin: tiempoActual
      });

      agregarLlegadas();

      if (proceso.restante > 0) {
        cola.push(proceso);
      } else {
        const retorno = tiempoActual - proceso.tiempoLlegada;
        const espera = retorno - proceso.rafaga;

        resultados.push({
          pid: proceso.pid,
          espera,
          retorno
        });
      }
    }

    const totalEspera = resultados.reduce(
      (total, proceso) => total + proceso.espera, 0
    );

    const totalRetorno = resultados.reduce(
      (total, proceso) => total + proceso.retorno, 0
    );

    return {
      algoritmo: 'RR',
      quantum,
      ordenEjecucion,
      resultados,
      promedioEspera: totalEspera / resultados.length,
      promedioRetorno: totalRetorno / resultados.length
    };
  }
}
