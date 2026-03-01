import { applyQueryFilters } from '../../common/database/query-filter.helper';
import { BID_QUERY_FILTERS } from './bid-query.filters';
import type { BidQueryDto } from '../dto/bid-query.dto';

describe('BID_QUERY_FILTERS', () => {
  let qb: { andWhere: jest.Mock };

  beforeEach(() => {
    qb = { andWhere: jest.fn() };
  });

  it('applies collectionId filter', () => {
    const query: BidQueryDto = { collectionId: 'col-1' };
    applyQueryFilters<BidQueryDto>(qb as any, query, BID_QUERY_FILTERS);
    expect(qb.andWhere).toHaveBeenCalledWith(expect.stringContaining('collectionId'), { collectionId: 'col-1' });
  });
});
