import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { createE2eApp } from './e2e-app';

describe('CollectionsController (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;
  const futureEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = await createE2eApp(moduleFixture);
    const register = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Col E2E',
        email: `col-e2e-${Date.now()}@example.com`,
        password: 'Password123!',
      });
    accessToken = (register.body as { access_token: string }).access_token;
  });

  afterAll(async () => {
    await app?.close();
  });

  it('POST /collections returns 401 without token', () => {
    return request(app.getHttpServer())
      .post('/collections')
      .send({ name: 'X', startingPrice: 100, endsAt: futureEndsAt })
      .expect(401);
  });

  it('POST /collections creates with valid token', () => {
    return request(app.getHttpServer())
      .post('/collections')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'E2E Collection',
        startingPrice: 99.99,
        endsAt: futureEndsAt,
      })
      .expect(201)
      .expect((res) => {
        expect(res.body).toHaveProperty('id');
        expect(res.body.name).toBe('E2E Collection');
        expect(res.body.status).toBe('active');
      });
  });

  it('GET /collections returns array', () => {
    return request(app.getHttpServer())
      .get('/collections')
      .expect(200)
      .expect((res) => expect(Array.isArray(res.body)).toBe(true));
  });

  it('GET /collections/:id returns 404 for bad id', () => {
    return request(app.getHttpServer())
      .get('/collections/00000000-0000-0000-0000-000000000000')
      .expect(404);
  });

  it('GET /collections/:id returns collection when found', async () => {
    const list = await request(app.getHttpServer()).get('/collections');
    const id = list.body[0]?.id;
    if (!id) return;
    return request(app.getHttpServer()).get(`/collections/${id}`).expect(200).expect((res) => expect(res.body.id).toBe(id));
  });

  it('PATCH /collections/:id returns 401 without token', async () => {
    const list = await request(app.getHttpServer()).get('/collections');
    const id = list.body[0]?.id ?? '00000000-0000-0000-0000-000000000000';
    return request(app.getHttpServer()).patch(`/collections/${id}`).send({ name: 'X' }).expect(401);
  });

  it('PATCH /collections/:id updates own collection', async () => {
    const create = await request(app.getHttpServer())
      .post('/collections')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'To Update', startingPrice: 50, endsAt: futureEndsAt });
    const id = (create.body as { id: string }).id;
    return request(app.getHttpServer())
      .patch(`/collections/${id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Updated Name' })
      .expect(200)
      .expect((res) => expect(res.body.name).toBe('Updated Name'));
  });

  it('DELETE /collections/:id returns 401 without token', async () => {
    const list = await request(app.getHttpServer()).get('/collections');
    const id = list.body[0]?.id ?? '00000000-0000-0000-0000-000000000000';
    return request(app.getHttpServer()).delete(`/collections/${id}`).expect(401);
  });

  it('DELETE /collections/:id deletes own collection', async () => {
    const create = await request(app.getHttpServer())
      .post('/collections')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'To Delete', startingPrice: 10, endsAt: futureEndsAt });
    const id = (create.body as { id: string }).id;
    return request(app.getHttpServer())
      .delete(`/collections/${id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
  });
});
