import type { SelectQueryBuilder } from 'typeorm';

/**
 * Describes a single filter: when the query has a value for `key`, apply `where` with params from `getParams(value)`.
 * Use this to avoid repeating "if (query.x) qb.andWhere(...)" across services.
 */
export interface QueryFilterSpec<T, K extends keyof T = keyof T> {
  key: K;
  where: string;
  getParams: (value: NonNullable<T[K]>) => Record<string, unknown>;
}

/**
 * Applies optional query filters to a TypeORM SelectQueryBuilder.
 * Only adds andWhere for specs whose key is present and not null/undefined in the query object.
 *
 * @example
 * applyQueryFilters(qb, query, [
 *   { key: 'status', where: 'collection.status = :status', getParams: (v) => ({ status: v }) },
 *   { key: 'minPrice', where: 'COALESCE(...) >= :min_price', getParams: (v) => ({ min_price: String(v) }) },
 * ]);
 */
export function applyQueryFilters<T extends object>(
  qb: SelectQueryBuilder<any>,
  query: T,
  specs: QueryFilterSpec<T>[],
): void {
  for (const spec of specs) {
    const value = (query as Record<string, unknown>)[spec.key as string];
    if (value == null) continue;
    qb.andWhere(spec.where, spec.getParams(value as NonNullable<T[keyof T]>));
  }
}
