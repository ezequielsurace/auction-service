import { applyQueryFilters } from './query-filter.helper';

describe('applyQueryFilters', () => {
  let qb: { andWhere: jest.Mock };

  beforeEach(() => {
    qb = { andWhere: jest.fn() };
  });

  it('adds andWhere for each present query key', () => {
    const query = { status: 'active', minPrice: 100 };
    const specs = [
      { key: 'status' as const, where: 'e.status = :status', getParams: (v: string) => ({ status: v }) },
      { key: 'minPrice' as const, where: 'e.price >= :min_price', getParams: (v: number) => ({ min_price: v }) },
    ];
    applyQueryFilters(qb as any, query, specs);
    expect(qb.andWhere).toHaveBeenCalledTimes(2);
    expect(qb.andWhere).toHaveBeenNthCalledWith(1, 'e.status = :status', { status: 'active' });
    expect(qb.andWhere).toHaveBeenNthCalledWith(2, 'e.price >= :min_price', { min_price: 100 });
  });

  it('skips keys that are null or undefined', () => {
    const query = { status: 'active', minPrice: undefined };
    const specs = [
      { key: 'status' as const, where: 'e.status = :status', getParams: (v: string) => ({ status: v }) },
      { key: 'minPrice' as const, where: 'e.price >= :min_price', getParams: (v: number) => ({ min_price: v }) },
    ];
    applyQueryFilters(qb as any, query, specs);
    expect(qb.andWhere).toHaveBeenCalledTimes(1);
    expect(qb.andWhere).toHaveBeenCalledWith('e.status = :status', { status: 'active' });
  });

  it('calls getParams with the query value', () => {
    const getParams = jest.fn((v: number) => ({ value: v * 2 }));
    const query = { count: 5 };
    const specs = [
      { key: 'count' as const, where: 'e.count = :value', getParams },
    ];
    applyQueryFilters(qb as any, query, specs);
    expect(getParams).toHaveBeenCalledWith(5);
    expect(qb.andWhere).toHaveBeenCalledWith('e.count = :value', { value: 10 });
  });

  it('does not call andWhere when no query keys are present', () => {
    applyQueryFilters(qb as any, {}, []);
    expect(qb.andWhere).not.toHaveBeenCalled();
  });
});
