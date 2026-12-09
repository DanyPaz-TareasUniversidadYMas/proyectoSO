import { BadRequestException } from '@nestjs/common';
import { MemoryController } from './memory.controller';
import { MemoryService } from './memory.service';

describe('MemoryController', () => {
  let controller: MemoryController;
  let service: MemoryService;

  beforeEach(() => {
    service = new MemoryService();
    controller = new MemoryController(service);
  });

  it('returns the current simulated memory state', () => {
    expect(controller.obtener()).toMatchObject({
      algoritmo: 'primer_ajuste',
      total: 1024,
      bloques: expect.any(Array),
    });
  });

  it('rejects an unsupported allocation algorithm', () => {
    expect(() => controller.obtener('siguiente_ajuste')).toThrow(
      BadRequestException,
    );
  });
});