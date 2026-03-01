import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return service info with docs and health links', () => {
      const root = appController.getRoot();
      expect(root.service).toBe('auction-service');
      expect(root.docs).toBe('/api/docs');
      expect(root.health).toBe('/health');
      expect(root.healthLive).toBe('/health/live');
      expect(root).toHaveProperty('version');
    });
  });
});
