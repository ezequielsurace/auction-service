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
import { CollectionsService } from './collections.service';
import { BidsService } from '../bids/bids.service';
import { CreateCollectionDto } from './dto/create-collection.dto';
import { UpdateCollectionDto } from './dto/update-collection.dto';
import { CollectionQueryDto } from './dto/collection-query.dto';
import { CollectionResponseDto } from './dto/collection-response.dto';
import { BidResponseDto } from '../bids/dto/bid-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('collections')
@Controller('collections')
export class CollectionsController {
  constructor(
    private readonly collectionsService: CollectionsService,
    private readonly bidsService: BidsService,
  ) { }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a collection (authenticated user becomes owner)' })
  @ApiResponse({ status: 201, description: 'Collection created', type: CollectionResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@CurrentUser() user: User, @Body() createCollectionDto: CreateCollectionDto) {
    return this.collectionsService.create(user.id, createCollectionDto);
  }

  @Get()
  @ApiOperation({ summary: 'List collections with filters' })
  @ApiResponse({ status: 200, description: 'List of collections', type: [CollectionResponseDto] })
  findAll(@Query() query: CollectionQueryDto) {
    return this.collectionsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get collection by ID' })
  @ApiResponse({ status: 200, description: 'Collection found', type: CollectionResponseDto })
  @ApiResponse({ status: 404, description: 'Collection not found' })
  findOne(@Param('id') id: string) {
    return this.collectionsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a collection (owner only)' })
  @ApiResponse({ status: 200, description: 'Collection updated', type: CollectionResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: not the collection owner' })
  @ApiResponse({ status: 404, description: 'Collection not found' })
  update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() updateCollectionDto: UpdateCollectionDto,
  ) {
    return this.collectionsService.update(id, user.id, updateCollectionDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a collection (owner only)' })
  @ApiResponse({ status: 200, description: 'Collection deleted' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: not the collection owner' })
  @ApiResponse({ status: 404, description: 'Collection not found' })
  remove(@Param('id') id: string, @CurrentUser() user: User) {
    return this.collectionsService.remove(id, user.id);
  }

  @Post(':collectionId/bids/:bidId/accept')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Accept a bid (collection owner only); closes auction' })
  @ApiResponse({ status: 200, description: 'Bid accepted, auction closed', type: BidResponseDto })
  @ApiResponse({ status: 400, description: 'Bid not pending' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: not the collection owner' })
  @ApiResponse({ status: 404, description: 'Collection or bid not found' })
  acceptBid(
    @Param('collectionId') collectionId: string,
    @Param('bidId') bidId: string,
    @CurrentUser() user: User,
  ) {
    return this.bidsService.acceptBid(collectionId, bidId, user.id);
  }

  @Post(':collectionId/bids/:bidId/reject')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reject a pending bid (collection owner only)' })
  @ApiResponse({ status: 200, description: 'Bid rejected', type: BidResponseDto })
  @ApiResponse({ status: 400, description: 'Bid not pending' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden: not the collection owner' })
  @ApiResponse({ status: 404, description: 'Collection or bid not found' })
  rejectBid(
    @Param('collectionId') collectionId: string,
    @Param('bidId') bidId: string,
    @CurrentUser() user: User,
  ) {
    return this.bidsService.rejectBid(collectionId, bidId, user.id);
  }
}
