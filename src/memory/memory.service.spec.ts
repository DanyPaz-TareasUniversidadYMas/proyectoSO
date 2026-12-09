import { MemoryService } from './memory.service';

describe('MemoryService', () => {
  it('uses first fit and best fit to allocate the next process in different holes', () => {
    const firstFit = new MemoryService().obtenerEstado('primer_ajuste');
    const bestFit = new MemoryService().obtenerEstado('mejor_ajuste');

    expect(firstFit.bloques.find((block) => block.pid === 10)?.inicio).toBe(
      100,
    );
    expect(bestFit.bloques.find((block) => block.pid === 10)?.inicio).toBe(
      750,
    );
  });

  it('coalesces free neighboring blocks after a process is released', () => {
    const service = new MemoryService();

    service.liberar(10);
    service.liberar(1);

    expect(service.obtenerEstado().bloques[0]).toMatchObject({
      inicio: 0,
      tamano: 160,
      estado: 'libre',
      pid: null,
    });
  });

  it('reports fragmentation from the demonstration layout', () => {
    const service = new MemoryService();

    expect(service.detectarAlertas()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ tipo: 'memoria_fragmentada' }),
      ]),
    );
  });
});
