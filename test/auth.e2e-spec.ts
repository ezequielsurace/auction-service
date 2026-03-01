import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { createE2eApp } from './e2e-app';

describe('AuthController (e2e)', () => {
  let app: INestApplication;
  const e2eUser = {
    name: 'E2E User',
    email: `e2e-${Date.now()}@example.com`,
    password: 'Password123!',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = await createE2eApp(moduleFixture);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('POST /auth/register returns 201 and access_token', () => {
    return request(app.getHttpServer())
      .post('/auth/register')
      .send(e2eUser)
      .expect(201)
      .expect((res) => {
        expect(res.body).toHaveProperty('access_token');
        expect(res.body.user.email).toBe(e2eUser.email);
      });
  });

  it('POST /auth/register returns 409 when email exists', () => {
    return request(app.getHttpServer()).post('/auth/register').send(e2eUser).expect(409);
  });

  it('POST /auth/login returns 401 for wrong password', () => {
    return request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: e2eUser.email, password: 'Wrong' })
      .expect(401);
  });

  it('POST /auth/login returns token for valid credentials', () => {
    return request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: e2eUser.email, password: e2eUser.password })
      .expect(201)
      .expect((res) => expect(res.body.access_token).toBeDefined());
  });

  it('GET /auth/me returns 401 without token', () => {
    return request(app.getHttpServer()).get('/auth/me').expect(401);
  });

  it('GET /auth/me returns user with Bearer token', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: e2eUser.email, password: e2eUser.password });
    const token = (login.body as { access_token: string }).access_token;
    return request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect((res) => expect(res.body.email).toBe(e2eUser.email));
  });

  it('PATCH /auth/me returns 401 without token', () => {
    return request(app.getHttpServer()).patch('/auth/me').send({ name: 'X' }).expect(401);
  });

  it('PATCH /auth/me updates name with valid token', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: e2eUser.email, password: e2eUser.password });
    const token = (login.body as { access_token: string }).access_token;
    return request(app.getHttpServer())
      .patch('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated' })
      .expect(200)
      .expect((res) => expect(res.body.name).toBe('Updated'));
  });
});
