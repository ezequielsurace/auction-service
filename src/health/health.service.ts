import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface HealthCheckResult {
  status: 'ok' | 'error';
  service: string;
  version: string;
  timestamp: string;
  uptimeSeconds: number;
  checks: {
    database: { status: 'up' | 'down'; latencyMs?: number; error?: string };
  };
}

@Injectable()
export class HealthService {
  private readonly startedAt = Date.now();

  constructor(private readonly dataSource: DataSource) {}

  async check(): Promise<HealthCheckResult> {
    const dbCheck = await this.checkDatabase();
    const allUp = dbCheck.status === 'up';
    return {
      status: allUp ? 'ok' : 'error',
      service: 'auction-service',
      version: process.env.npm_package_version ?? '0.0.1',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor((Date.now() - this.startedAt) / 1000),
      checks: { database: dbCheck },
    };
  }

  /** Liveness: process is running. No DB check. */
  live(): { status: 'ok'; timestamp: string } {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  private async checkDatabase(): Promise<
    { status: 'up'; latencyMs: number } | { status: 'down'; error: string }
  > {
    const start = Date.now();
    try {
      if (!this.dataSource.isInitialized) {
        return { status: 'down', error: 'DataSource not initialized' };
      }
      await this.dataSource.query('SELECT 1');
      return { status: 'up', latencyMs: Date.now() - start };
    } catch (err) {
      return {
        status: 'down',
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }
}
