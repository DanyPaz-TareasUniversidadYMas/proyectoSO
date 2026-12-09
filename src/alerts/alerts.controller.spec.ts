import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';

describe('AlertsController', () => {
  let app: INestApplication;
  const alertas = [
    {
      tipo: 'archivo_corrupto',
      severidad: 'alta',
      mensaje: 'La cadena del archivo está rota.',
    },
  ];

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AlertsController],
      providers: [
        {
          provide: AlertsService,
          useValue: { findAll: async () => alertas },
        },
      ],
    }).compile();

    app = module.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(['/alertas', '/alerts'])('serves detected alerts at %s', async (path) => {
    await request(app.getHttpServer()).get(path).expect(200).expect(alertas);
  });
});
