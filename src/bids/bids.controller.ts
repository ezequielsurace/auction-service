import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { BidsService } from './bids.service';
import { CreateBidDto } from './dto/create-bid.dto';
import { UpdateBidDto } from './dto/update-bid.dto';
import { BidQueryDto } from './dto/bid-query.dto';
import { BidResponseDto } from './dto/bid-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('bids')
@Controller('bids')
export class BidsController {
  constructor(private readonly bidsService: BidsService) { }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a bid' })
  @ApiResponse({ status: 201, description: 'Bid created', type: BidResponseDto })
  @ApiResponse({ status: 400, description: 'Validation error or business rule' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Collection not found' })
  create(@CurrentUser() user: User, @Body() createBidDto: CreateBidDto) {
    return this.bidsService.create(user.id, createBidDto);
  }

  @Get()
  @ApiOperation({ summary: 'List bids, optionally by collection' })
  @ApiResponse({ status: 200, description: 'List of bids', type: [BidResponseDto] })
  findAll(@Query() query: BidQueryDto) {
    return this.bidsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get bid by ID' })
  @ApiResponse({ status: 200, description: 'Bid found', type: BidResponseDto })
  @ApiResponse({ status: 404, description: 'Bid not found' })
  findOne(@Param('id') id: string) {
    return this.bidsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a pending bid' })
  @ApiResponse({ status: 200, description: 'Bid updated', type: BidResponseDto })
  @ApiResponse({ status: 400, description: 'Only pending bids can be updated' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Bid not found' })
  update(@CurrentUser() user: User, @Param('id') id: string, @Body() updateBidDto: UpdateBidDto) {
    return this.bidsService.update(id, user.id, updateBidDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a pending bid' })
  @ApiResponse({ status: 200, description: 'Bid deleted' })
  @ApiResponse({ status: 400, description: 'Only pending bids can be deleted' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Bid not found' })
  remove(@CurrentUser() user: User, @Param('id') id: string) {
    return this.bidsService.remove(id, user.id);
  }
}
