/**
 * Collection lifecycle status.
 * - ACTIVE: auction is open for bids; scheduler will transition to ENDED when endsAt is past.
 * - ENDED: auction ended by time (set automatically by scheduler and accepts the current pending bid as winner).
 * - CLOSED: auction closed by action (e.g. bid accepted).
 * - CANCELLED: auction cancelled by owner of the collection.
 */
export enum CollectionStatus {
  ACTIVE = 'active',
  ENDED = 'ended',
  CLOSED = 'closed',
  CANCELLED = 'cancelled',
}
