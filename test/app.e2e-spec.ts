import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { createE2eApp } from './e2e-app';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = await createE2eApp(moduleFixture);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('GET / returns service info and links', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect((res) => {
        expect(res.body).toMatchObject({
          service: 'auction-service',
          docs: '/api/docs',
          health: '/health',
          healthLive: '/health/live',
        });
        expect(res.body).toHaveProperty('version');
      });
  });

  it('GET /health returns readiness with database check', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('ok');
        expect(res.body.checks.database.status).toBe('up');
        expect(res.body).toHaveProperty('uptimeSeconds');
        expect(res.body).toHaveProperty('timestamp');
      });
  });

  it('GET /health/live returns liveness', () => {
    return request(app.getHttpServer())
      .get('/health/live')
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('ok');
        expect(res.body).toHaveProperty('timestamp');
      });
  });
});
