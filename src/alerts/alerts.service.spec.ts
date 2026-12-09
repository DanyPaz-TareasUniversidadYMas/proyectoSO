import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import { FileSystemService } from '../file-system/file-system.service';
import { MemoryService } from '../memory/memory.service';
import { ProcessService } from '../process/process.service';
import { ProcessState } from '../process/enums/process-state.enum';
import { AlertsService } from './alerts.service';

describe('AlertsService', () => {
  let service: AlertsService;
  let processService: {
    findAll: jest.Mock<() => Promise<unknown[]>>;
  };

  beforeEach(async () => {
    processService = {
      findAll: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([
        {
          pid: 42,
          state: ProcessState.BLOCKED,
          blockedAt: new Date(Date.now() - 6 * 60 * 1000),
        },
      ]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AlertsService,
        MemoryService,
        FileSystemService,
        { provide: ProcessService, useValue: processService },
      ],
    }).compile();

    service = module.get<AlertsService>(AlertsService);
  });

  it('aggregates blocked-process, memory, and file-system alerts', async () => {
    const alerts = await service.findAll();

    expect(alerts.map((alert) => alert.tipo)).toEqual(
      expect.arrayContaining([
        'proceso_bloqueado',
        'memoria_fragmentada',
        'archivo_corrupto',
      ]),
    );
  });

  it('does not report a process blocked for less than five minutes', async () => {
    processService.findAll.mockResolvedValue([
      {
        pid: 43,
        state: ProcessState.BLOCKED,
        blockedAt: new Date(Date.now() - 60 * 1000),
      },
    ]);

    const alerts = await service.findAll();

    expect(alerts.some((alert) => alert.tipo === 'proceso_bloqueado')).toBe(
      false,
    );
  });
});
