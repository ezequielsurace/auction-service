import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getRoot(): {
    service: string;
    version: string;
    docs: string;
    health: string;
    healthLive: string;
  } {
    return {
      service: 'auction-service',
      version: process.env.npm_package_version ?? '0.0.1',
      docs: '/api/docs',
      health: '/health',
      healthLive: '/health/live',
    };
  }
}
