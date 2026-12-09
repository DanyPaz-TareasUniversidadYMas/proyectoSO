import { Injectable } from '@nestjs/common';

export type AlgoritmoMemoria = 'primer_ajuste' | 'mejor_ajuste';

export interface BloqueMemoria {
  inicio: number;
  tamano: number;
  estado: 'libre' | 'ocupado';
  pid: number | null;
}

export interface AlertaSistema {
  tipo: string;
  severidad: 'media' | 'alta';
  mensaje: string;
}

@Injectable()
export class MemoryService {
  readonly total = 1024; // KB simulados
  private readonly umbralMemoriaLlena = 0.05; // menos del 5% libre
  private readonly umbralFragmentacion = 0.5; // fragmentación externa >= 0.5

  private algoritmo: AlgoritmoMemoria = 'primer_ajuste';
  private bloques: BloqueMemoria[] = [];

  constructor() {
    this.simular(this.algoritmo);
  }

  /** Reinicia la memoria y repite una secuencia fija de asignaciones y liberaciones. */
  simular(algoritmo: AlgoritmoMemoria): void {
    this.algoritmo = algoritmo;
    this.bloques = [
      { inicio: 0, tamano: this.total, estado: 'libre', pid: null },
    ];

    const solicitudes = [
      { pid: 1, tamano: 100 },
      { pid: 2, tamano: 60 },
      { pid: 3, tamano: 150 },
      { pid: 4, tamano: 40 },
      { pid: 5, tamano: 200 },
      { pid: 6, tamano: 80 },
      { pid: 7, tamano: 120 },
      { pid: 8, tamano: 30 },
      { pid: 9, tamano: 244 },
    ];
    for (const s of solicitudes) this.asignar(s.pid, s.tamano);

    // Terminan algunos procesos: quedan huecos dispersos
    for (const pid of [2, 4, 6, 8]) this.liberar(pid);

    // Llega un proceso pequeño: aquí se nota la diferencia entre algoritmos
    this.asignar(10, 25);
  }

  /** Asigna `tamano` KB al proceso `pid`. Devuelve false si no hay hueco donde quepa. */
  asignar(
    pid: number,
    tamano: number,
    algoritmo: AlgoritmoMemoria = this.algoritmo,
  ): boolean {
    const candidatos = this.bloques.filter(
      (b) => b.estado === 'libre' && b.tamano >= tamano,
    );
    if (candidatos.length === 0) return false;

    // Los bloques siempre están ordenados por dirección de inicio
    const elegido =
      algoritmo === 'primer_ajuste'
        ? candidatos[0]
        : candidatos.reduce((mejor, b) => (b.tamano < mejor.tamano ? b : mejor));

    const indice = this.bloques.indexOf(elegido);
    const restante = elegido.tamano - tamano;
    const nuevos: BloqueMemoria[] = [
      { inicio: elegido.inicio, tamano, estado: 'ocupado', pid },
    ];
    if (restante > 0) {
      nuevos.push({
        inicio: elegido.inicio + tamano,
        tamano: restante,
        estado: 'libre',
        pid: null,
      });
    }
    this.bloques.splice(indice, 1, ...nuevos);
    return true;
  }

  /** Libera la memoria del proceso y fusiona huecos libres contiguos. */
  liberar(pid: number): void {
    for (const b of this.bloques) {
      if (b.pid === pid) {
        b.estado = 'libre';
        b.pid = null;
      }
    }
    this.fusionarHuecos();
  }

  private fusionarHuecos(): void {
    const resultado: BloqueMemoria[] = [];
    for (const b of this.bloques) {
      const anterior = resultado[resultado.length - 1];
      if (anterior && anterior.estado === 'libre' && b.estado === 'libre') {
        anterior.tamano += b.tamano;
      } else {
        resultado.push({ ...b });
      }
    }
    this.bloques = resultado;
  }

  private metricas() {
    const huecos = this.bloques.filter((b) => b.estado === 'libre');
    const libreTotal = huecos.reduce((suma, b) => suma + b.tamano, 0);
    const mayorHueco = huecos.reduce((m, b) => Math.max(m, b.tamano), 0);
    const fragmentacion =
      libreTotal > 0 ? 1 - mayorHueco / libreTotal : 0;
    return {
      libreTotal,
      ocupadoTotal: this.total - libreTotal,
      mayorHueco,
      numeroHuecos: huecos.length,
      fragmentacion: Math.round(fragmentacion * 100) / 100,
    };
  }

  /** Estado para GET /memoria. Si se indica un algoritmo, se reinicia la simulación con él. */
  obtenerEstado(algoritmo?: AlgoritmoMemoria) {
    if (algoritmo) this.simular(algoritmo);
    const m = this.metricas();
    return {
      algoritmo: this.algoritmo,
      total: this.total,
      libre_total: m.libreTotal,
      ocupado_total: m.ocupadoTotal,
      mayor_hueco: m.mayorHueco,
      numero_huecos: m.numeroHuecos,
      fragmentacion: m.fragmentacion,
      bloques: this.bloques,
    };
  }

  /** Para que el módulo de alertas lo consuma. */
  detectarAlertas(): AlertaSistema[] {
    const m = this.metricas();
    const alertas: AlertaSistema[] = [];

    if (m.libreTotal / this.total < this.umbralMemoriaLlena) {
      alertas.push({
        tipo: 'memoria_llena',
        severidad: 'alta',
        mensaje: `Solo quedan ${m.libreTotal} KB libres de ${this.total} KB (posible fuga de memoria).`,
      });
    }
    if (m.libreTotal > 0 && m.fragmentacion >= this.umbralFragmentacion) {
      alertas.push({
        tipo: 'memoria_fragmentada',
        severidad: 'media',
        mensaje: `Fragmentación ${m.fragmentacion}: hay ${m.libreTotal} KB libres en ${m.numeroHuecos} huecos, pero el mayor es de ${m.mayorHueco} KB.`,
      });
    }
    return alertas;
  }
}