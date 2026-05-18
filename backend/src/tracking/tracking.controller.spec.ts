import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { TrackingModule } from './tracking.module';

describe('TrackingController (compat redirect)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [TrackingModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should redirect /track/:token to /orders/tracking/:token', async () => {
    const token = 'dummy-token';
    const response = await request(app.getHttpServer()).get(`/track/${token}`).expect(301);
    expect(response.headers['location']).toBe(`/orders/tracking/${token}`);
  });
});
