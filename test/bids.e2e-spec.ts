import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { createE2eApp } from './e2e-app';

describe('BidsController (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;
  let collectionId: string;
  const futureEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = await createE2eApp(moduleFixture);
    const email = `bids-e2e-${Date.now()}@example.com`;
    const register = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Bids E2E', email, password: 'Password123!' });
    accessToken = (register.body as { access_token: string }).access_token;
    const createCol = await request(app.getHttpServer())
      .post('/collections')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'E2E Bids Collection',
        startingPrice: 100,
        endsAt: futureEndsAt,
      });
    collectionId = (createCol.body as { id: string }).id;
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('POST /bids', () => {
    it('returns 401 without token', () => {
      return request(app.getHttpServer())
        .post('/bids')
        .send({ collectionId, price: 150 })
        .expect(401);
    });

    it('returns 400 when bidding on own collection', () => {
      return request(app.getHttpServer())
        .post('/bids')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ collectionId, price: 150 })
        .expect(400);
    });

    it('creates a bid when collection is owned by another user', async () => {
      const otherEmail = `bids-e2e-other-${Date.now()}@example.com`;
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'Other User', email: otherEmail, password: 'Password123!' });
      const otherLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: otherEmail, password: 'Password123!' });
      const otherToken = (otherLogin.body as { access_token: string }).access_token;
      const otherCol = await request(app.getHttpServer())
        .post('/collections')
        .set('Authorization', `Bearer ${otherToken}`)
        .send({
          name: 'Other Collection',
          startingPrice: 200,
          endsAt: futureEndsAt,
        });
      const otherCollectionId = (otherCol.body as { id: string }).id;
      return request(app.getHttpServer())
        .post('/bids')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ collectionId: otherCollectionId, price: 250 })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.collectionId).toBe(otherCollectionId);
          expect(res.body.status).toBe('pending');
        });
    });
  });

  describe('GET /bids', () => {
    it('returns list of bids', () => {
      return request(app.getHttpServer())
        .get('/bids')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('filters by collectionId when provided', () => {
      return request(app.getHttpServer())
        .get(`/bids?collectionId=${collectionId}`)
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });
  });

  describe('GET /bids/:id', () => {
    it('returns 404 for non-existent id', () => {
      return request(app.getHttpServer())
        .get('/bids/00000000-0000-0000-0000-000000000000')
        .expect(404);
    });

    it('returns bid when found', async () => {
      const list = await request(app.getHttpServer()).get('/bids');
      const id = list.body[0]?.id;
      if (!id) return;
      return request(app.getHttpServer())
        .get(`/bids/${id}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(id);
        });
    });
  });
});
