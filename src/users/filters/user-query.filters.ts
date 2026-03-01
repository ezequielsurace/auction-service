import type { QueryFilterSpec } from '../../common/database/query-filter.helper';
import type { UserQueryDto } from '../dto/user-query.dto';

const USER_ALIAS = 'user';

/**
 * Filter specs for user list query params.
 * Used with applyQueryFilters(qb, query, USER_QUERY_FILTERS).
 */
export const USER_QUERY_FILTERS: QueryFilterSpec<UserQueryDto>[] = [
  {
    key: 'email',
    where: `${USER_ALIAS}.email = :email`,
    getParams: (v) => ({ email: v }),
  },
];
