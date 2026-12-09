import { FileSystemService } from './file-system.service';

describe('FileSystemService', () => {
  let service: FileSystemService;

  beforeEach(() => {
    service = new FileSystemService();
  });

  it('returns the simulated FAT and identifies healthy file chains', () => {
    const state = service.obtenerEstado();

    expect(state.bloques_totales).toBe(32);
    expect(state.archivos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          nombre: 'notas.txt',
          cadena: [0, 5, 9],
          estado: 'ok',
        }),
      ]),
    );
  });

  it('detects loops and broken chains as file corruption alerts', () => {
    expect(service.detectarAlertas()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          tipo: 'archivo_corrupto',
          mensaje: expect.stringContaining('log.bin'),
        }),
        expect.objectContaining({
          tipo: 'archivo_corrupto',
          mensaje: expect.stringContaining('config.dat'),
        }),
      ]),
    );
  });
});
