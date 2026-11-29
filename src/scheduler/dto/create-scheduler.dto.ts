export class ProcesoDto {
  pid: number;
  rafaga: number;
  tiempoLlegada: number;
  prioridad: number;
}

export class CreateSchedulerDto {
  algoritmo: 'FCFS' | 'RR';
  quantum?: number;
  procesos: ProcesoDto[];
}
