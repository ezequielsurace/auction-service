import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('app')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Service info and links' })
  @ApiResponse({ status: 200, description: 'Service name, version, and links' })
  getRoot() {
    return this.appService.getRoot();
  }
}
