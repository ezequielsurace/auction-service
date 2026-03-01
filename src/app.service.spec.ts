import { Test, TestingModule } from '@nestjs/testing';
import { AppService } from './app.service';

describe('AppService', () => {
  let service: AppService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AppService],
    }).compile();

    service = module.get<AppService>(AppService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getRoot', () => {
    it('returns service info with docs and health links', () => {
      const root = service.getRoot();
      expect(root.service).toBe('auction-service');
      expect(root.docs).toBe('/api/docs');
      expect(root.health).toBe('/health');
      expect(root.healthLive).toBe('/health/live');
      expect(root).toHaveProperty('version');
    });
  });
});
