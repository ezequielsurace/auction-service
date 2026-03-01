import crypto from 'node:crypto';

// @nestjs/schedule (cron) expects global crypto.randomUUID(); polyfill for Jest/node
if (typeof (globalThis as unknown as { crypto?: unknown }).crypto === 'undefined') {
  (globalThis as unknown as { crypto: { randomUUID: () => string } }).crypto = {
    randomUUID: () => crypto.randomUUID(),
  };
}
