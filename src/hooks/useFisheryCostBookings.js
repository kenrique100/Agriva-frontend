import { useFetch } from './useFetch';

/**
 * The backend returns a plain List<CostBooking> (not a PageResponse).
 * Filtering by status is done client-side so we fetch the full list once.
 *
 * @param {object} opts
 * @param {boolean} opts.skip — disable (used to gate master-only endpoint)
 */
export function useFisheryCostBookings({ skip = false } = {}) {
    if (skip) return useFetch(null);
    return useFetch('/fishery/cost-bookings', { keepPreviousData: true });
}