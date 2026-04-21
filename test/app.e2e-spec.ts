import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { seedDatabase } from '../prisma/seed-data';
import { createPrismaClientOptions } from '../src/modules/prisma/prisma-client-options';
import { AppModule } from './../src/app.module';
import { PrismaClient } from 'generated/prisma/client';

describe('Analytics API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaClient;
  let seeded: Awaited<ReturnType<typeof seedDatabase>>;

  beforeAll(async () => {
    prisma = new PrismaClient(createPrismaClientOptions());
    seeded = await seedDatabase(prisma);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('GET / returns project info', async () => {
    const response = await request(app.getHttpServer()).get('/').expect(200);
    expect(response.body).toEqual({ hello: 'Hello World!' });
  });

  it('GET /analytics/readers returns readers list and total', async () => {
    const response = await request(app.getHttpServer())
      .get('/analytics/readers')
      .query({ facultyId: seeded.faculties.engineeringFaculty.id })
      .expect(200);

    expect(response.body.total).toBeGreaterThanOrEqual(4);
    expect(
      response.body.items.some((item: { fullName: string }) => item.fullName.includes('Ivanov')),
    ).toBe(true);
  });

  it('GET /analytics/debtors filters overdue readers by days', async () => {
    const response = await request(app.getHttpServer())
      .get('/analytics/debtors')
      .query({ minOverdueDays: 10 })
      .expect(200);

    expect(response.body.total).toBe(2);
    expect(
      response.body.items.map((item: { fullName: string }) => item.fullName),
    ).toEqual(expect.arrayContaining(['Ivanov Ivan Ivanovich', 'Orlov Sergey Petrovich']));
  });

  it('GET /analytics/books/availability shows available subscription copies', async () => {
    const response = await request(app.getHttpServer())
      .get('/analytics/books/availability')
      .query({ publicationId: seeded.publications.algorithms.id })
      .expect(200);

    expect(response.body.publicationId).toBe(seeded.publications.algorithms.id);
    expect(response.body.totalAvailable).toBeGreaterThan(0);
    expect(response.body.subscriptions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          libraryPointName: 'Subscription A',
        }),
      ]),
    );
  });

  it('GET /analytics/books/:publicationId/holders returns holders and earliest due reader', async () => {
    const response = await request(app.getHttpServer())
      .get(`/analytics/books/${seeded.publications.algorithms.id}/holders`)
      .expect(200);

    expect(response.body.total).toBe(2);
    expect(response.body.earliestDueReader.readerName).toBe('Orlov Sergey Petrovich');
  });

  it('GET /analytics/suspended-readers returns long suspensions', async () => {
    const response = await request(app.getHttpServer())
      .get('/analytics/suspended-readers')
      .query({ minDurationDays: 60 })
      .expect(200);

    expect(response.body.total).toBe(1);
    expect(response.body.items[0].fullName).toBe('Ivanov Ivan Ivanovich');
  });
});
