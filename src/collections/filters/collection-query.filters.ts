import type { QueryFilterSpec } from '../../common/database/query-filter.helper';
import type { CollectionQueryDto } from '../dto/collection-query.dto';

const COLLECTION_ALIAS = 'collection';
const priceExpr = `COALESCE(${COLLECTION_ALIAS}.current_highest_bid, ${COLLECTION_ALIAS}.starting_price)`;

/**
 * Filter specs for GET /collections query params.
 * Used with applyQueryFilters(qb, query, COLLECTION_QUERY_FILTERS).
 */
export const COLLECTION_QUERY_FILTERS: QueryFilterSpec<CollectionQueryDto>[] = [
  {
    key: 'status',
    where: `${COLLECTION_ALIAS}.status = :status`,
    getParams: (v) => ({ status: v }),
  },
  {
    key: 'minPrice',
    where: `(${priceExpr} >= :min_price)`,
    getParams: (v) => ({ min_price: String(v) }),
  },
  {
    key: 'maxPrice',
    where: `(${priceExpr} <= :max_price)`,
    getParams: (v) => ({ max_price: String(v) }),
  },
];
