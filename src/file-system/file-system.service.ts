import { Injectable } from '@nestjs/common';

export const EOF = -1;

/** null = bloque libre, -1 = fin de archivo, n = siguiente bloque de la cadena */
export type EntradaFat = number | null;
export type EstadoArchivo = 'ok' | 'bucle' | 'rota';

export interface Archivo {
  nombre: string;
  inicio: number;
}

export interface AlertaSistema {
  tipo: string;
  severidad: 'media' | 'alta';
  mensaje: string;
}

@Injectable()
export class FileSystemService {
  readonly totalBloques = 32;
  private fat: EntradaFat[] = Array.from(
    { length: this.totalBloques },
    (): EntradaFat => null,
  );
  private archivos: Archivo[] = [];

  constructor() {
    this.cargarEjemplo();
  }

  /** Enlaza los bloques indicados en la FAT y registra el archivo. */
  private registrar(nombre: string, bloques: number[]): void {
    bloques.forEach((bloque, i) => {
      this.fat[bloque] = i < bloques.length - 1 ? bloques[i + 1] : EOF;
    });
    this.archivos.push({ nombre, inicio: bloques[0] });
  }

  private cargarEjemplo(): void {
    // Archivos sanos (bloques no contiguos, como en una FAT real)
    this.registrar('notas.txt', [0, 5, 9]);
    this.registrar('datos.csv', [1, 2, 7, 8]);

    // Archivo con bucle: el último bloque apunta al primero
    this.registrar('log.bin', [14, 15, 16]);
    this.fat[16] = 14;

    // Archivo con cadena rota: el bloque 21 apunta al bloque 30, que está libre
    this.registrar('config.dat', [20, 21]);
    this.fat[21] = 30;
  }

  /** Recorre la cadena desde el bloque inicial y valida su integridad. */
  private recorrer(inicio: number): { cadena: number[]; estado: EstadoArchivo } {
    const visitados = new Set<number>();
    const cadena: number[] = [];
    let actual = inicio;

    while (true) {
      if (actual < 0 || actual >= this.totalBloques) {
        return { cadena, estado: 'rota' };
      }
      if (visitados.has(actual)) {
        cadena.push(actual); // se muestra el bloque repetido para evidenciar el bucle
        return { cadena, estado: 'bucle' };
      }
      visitados.add(actual);
      cadena.push(actual);

      const siguiente = this.fat[actual];
      if (siguiente === null) return { cadena, estado: 'rota' };
      if (siguiente === EOF) return { cadena, estado: 'ok' };
      actual = siguiente;
    }
  }

  /** Estado para GET /archivos. */
  obtenerEstado() {
    const tabla = this.fat.map((siguiente, bloque) => ({
      bloque,
      siguiente,
      estado: siguiente === null ? 'libre' : 'ocupado',
    }));
    const libres = tabla.filter((t) => t.estado === 'libre').length;

    return {
      bloques_totales: this.totalBloques,
      libres,
      ocupados: this.totalBloques - libres,
      fat: tabla,
      archivos: this.archivos.map((a) => ({
        nombre: a.nombre,
        inicio: a.inicio,
        ...this.recorrer(a.inicio),
      })),
    };
  }

  /** Para que el módulo de alertas lo consuma. */
  detectarAlertas(): AlertaSistema[] {
    const alertas: AlertaSistema[] = [];
    for (const a of this.archivos) {
      const { cadena, estado } = this.recorrer(a.inicio);
      if (estado === 'ok') continue;
      alertas.push({
        tipo: 'archivo_corrupto',
        severidad: 'alta',
        mensaje: `El archivo ${a.nombre} tiene una cadena de bloques ${
          estado === 'bucle' ? 'en bucle' : 'rota'
        }: ${cadena.join(' → ')}`,
      });
    }
    return alertas;
  }
}