import type { QueryFilterSpec } from '../../common/database/query-filter.helper';
import type { BidQueryDto } from '../dto/bid-query.dto';

const BID_ALIAS = 'bid';

/**
 * Filter specs for GET /bids query params.
 * Used with applyQueryFilters(qb, query, BID_QUERY_FILTERS).
 */
export const BID_QUERY_FILTERS: QueryFilterSpec<BidQueryDto>[] = [
  {
    key: 'collectionId',
    where: `${BID_ALIAS}.collectionId = :collectionId`,
    getParams: (v) => ({ collectionId: v }),
  },
];
