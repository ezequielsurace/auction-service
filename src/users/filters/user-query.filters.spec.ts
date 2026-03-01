import { applyQueryFilters } from '../../common/database/query-filter.helper';
import { USER_QUERY_FILTERS } from './user-query.filters';
import type { UserQueryDto } from '../dto/user-query.dto';

describe('USER_QUERY_FILTERS', () => {
  let qb: { andWhere: jest.Mock };

  beforeEach(() => {
    qb = { andWhere: jest.fn() };
  });

  it('applies email filter', () => {
    const query: UserQueryDto = { email: 'test@example.com' };
    applyQueryFilters<UserQueryDto>(qb as any, query, USER_QUERY_FILTERS);
    expect(qb.andWhere).toHaveBeenCalledWith(expect.stringContaining('email'), { email: 'test@example.com' });
  });
});
