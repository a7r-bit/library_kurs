import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { PrismaClient } from '@prisma/client';
import { seedDatabase } from '../prisma/seed-data';
import { createPrismaClientOptions } from '../src/modules/prisma/prisma-client-options';

async function main() {
  const port = 3100;
  const host = '127.0.0.1';
  const baseUrl = `http://${host}:${port}`;
  const prisma = new PrismaClient(createPrismaClientOptions());
  const seeded = await seedDatabase(prisma);
  const serverProcess = spawn('node', ['dist/src/main.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      HOST: host,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let serverLogs = '';
  serverProcess.stdout.on('data', (chunk) => {
    serverLogs += chunk.toString();
  });
  serverProcess.stderr.on('data', (chunk) => {
    serverLogs += chunk.toString();
  });

  try {
    await waitForServer(`${baseUrl}/`);

    const rootResponse = await fetchJson(`${baseUrl}/`);
    assert.deepEqual(rootResponse, { hello: 'Hello World!' });

    const readersResponse = await fetchJson(
      `${baseUrl}/analytics/readers?facultyId=${seeded.faculties.engineeringFaculty.id}`,
    );
    assert.equal(readersResponse.total, 3);
    assert.ok(
      readersResponse.items.some((item: { fullName: string }) => item.fullName.includes('Ivanov')),
    );

    const debtorsResponse = await fetchJson(`${baseUrl}/analytics/debtors?minOverdueDays=10`);
    assert.equal(debtorsResponse.total, 2);
    assert.deepEqual(
      debtorsResponse.items.map((item: { fullName: string }) => item.fullName).sort(),
      ['Ivanov Ivan Ivanovich', 'Orlov Sergey Petrovich'].sort(),
    );

    const availabilityResponse = await fetchJson(
      `${baseUrl}/analytics/books/availability?publicationId=${seeded.publications.algorithms.id}`,
    );
    assert.equal(availabilityResponse.publicationId, seeded.publications.algorithms.id);
    assert.ok(availabilityResponse.totalAvailable > 0);

    const holdersResponse = await fetchJson(
      `${baseUrl}/analytics/books/${seeded.publications.algorithms.id}/holders`,
    );
    assert.equal(holdersResponse.total, 2);
    assert.equal(holdersResponse.earliestDueReader.readerName, 'Orlov Sergey Petrovich');

    const suspendedResponse = await fetchJson(
      `${baseUrl}/analytics/suspended-readers?minDurationDays=60`,
    );
    assert.equal(suspendedResponse.total, 1);
    assert.equal(suspendedResponse.items[0].fullName, 'Ivanov Ivan Ivanovich');

    const createdFaculty = await fetchJson(`${baseUrl}/faculties`, {
      method: 'POST',
      body: {
        name: 'Architecture Faculty',
      },
    });
    assert.equal(createdFaculty.name, 'Architecture Faculty');

    const updatedFaculty = await fetchJson(`${baseUrl}/faculties/${createdFaculty.id}`, {
      method: 'PATCH',
      body: {
        name: 'Architecture and Design Faculty',
      },
    });
    assert.equal(updatedFaculty.name, 'Architecture and Design Faculty');

    const createdReader = await fetchJson(`${baseUrl}/readers`, {
      method: 'POST',
      body: {
        libraryCardNumber: 'R-9001',
        category: 'APPLICANT',
        firstName: 'Nikita',
        lastName: 'Volkov',
        middleName: 'Olegovich',
        temporaryProfile: {
          organization: 'Admissions Office',
          readingRoomOnly: true,
        },
      },
    });
    assert.equal(createdReader.category, 'APPLICANT');
    assert.equal(createdReader.temporaryProfile.organization, 'Admissions Office');

    const createdPublication = await fetchJson(`${baseUrl}/publications`, {
      method: 'POST',
      body: {
        title: 'Distributed Systems Handbook',
        literatureType: 'BOOK',
        publishYear: 2024,
        authorIds: [seeded.authors.cormen.id],
      },
    });
    assert.equal(createdPublication.title, 'Distributed Systems Handbook');
    assert.equal(createdPublication.publicationAuthors.length, 1);

    const createdItemCopy = await fetchJson(`${baseUrl}/item-copies`, {
      method: 'POST',
      body: {
        publicationId: createdPublication.id,
        inventoryNumber: 'INV-NEW-001',
        libraryPointId: seeded.libraryPoints.subscriptionA.id,
        price: 150,
      },
    });
    assert.equal(createdItemCopy.inventoryNumber, 'INV-NEW-001');

    const createdLoan = await fetchJson(`${baseUrl}/loans`, {
      method: 'POST',
      body: {
        readerId: createdReader.id,
        itemCopyId: createdItemCopy.id,
        libraryPointId: seeded.libraryPoints.subscriptionA.id,
        dueAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
      },
    });
    assert.equal(createdLoan.status, 'ACTIVE');

    const updatedLoan = await fetchJson(`${baseUrl}/loans/${createdLoan.id}`, {
      method: 'PATCH',
      body: {
        returnedAt: new Date().toISOString(),
        status: 'RETURNED',
      },
    });
    assert.equal(updatedLoan.status, 'RETURNED');

    const loansList = await fetchJson(`${baseUrl}/loans`);
    assert.ok(loansList.total >= 1);

    await fetchJson(`${baseUrl}/faculties/${createdFaculty.id}`, { method: 'DELETE' });

    console.log('Analytics integration checks passed');
  } finally {
    serverProcess.kill();
    await onceProcessClosed(serverProcess);
    await prisma.$disconnect();
  }
}

async function fetchJson(
  url: string,
  options?: {
    method?: string;
    body?: unknown;
  },
) {
  const response = await fetch(url, {
    method: options?.method ?? 'GET',
    headers: options?.body
      ? {
          'content-type': 'application/json',
        }
      : undefined,
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });
  const body = await response.json();

  if (!response.ok) {
    throw new Error(`Request to ${url} failed with status ${response.status}: ${JSON.stringify(body)}`);
  }

  return body;
}

async function waitForServer(url: string) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {
      // Wait for the server to come up.
    }

    await sleep(500);
  }

  throw new Error(`Server did not start in time: ${url}`);
}

async function onceProcessClosed(serverProcess: ReturnType<typeof spawn>) {
  if (serverProcess.killed) {
    return;
  }

  await new Promise<void>((resolve) => {
    serverProcess.once('close', () => resolve());
    setTimeout(() => resolve(), 1_000);
  });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
