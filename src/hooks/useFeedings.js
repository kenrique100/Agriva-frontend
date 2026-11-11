import { useFetch } from './useFetch';

/**
 * Offset-paginated list of feeding events with optional filters.
 *
 * Backend route: GET /api/v1/feeding/feedings?page&size[&consumerType][&consumerId]
 * Constraint (enforced by controller): consumerId requires consumerType.
 * If violated, we pass null to `useFetch` so no request is fired.
 */
export function useFeedings(page = 0, size = 20, consumerType = null, consumerId = null) {
    const url = (consumerId && !consumerType)
        ? null
        : (() => {
            let u = `/feeding/feedings?page=${page}&size=${size}`;
            if (consumerType) u += `&consumerType=${consumerType}`;
            if (consumerId)   u += `&consumerId=${consumerId}`;
            return u;
        })();

    return useFetch(url);
}

/**
 * Pond dropdown options for the consumer picker (first 100).
 * Enabled only when the Fishery module is active.
 */
export function usePondOptions(enabled = true) {
    return useFetch(enabled ? '/fishery/ponds?page=0&size=100' : null);
}

/**
 * Poultry house dropdown options for the consumer picker (first 100).
 * Enabled only when the Poultry module is active.
 */
export function useHouseOptions(enabled = true) {
    return useFetch(enabled ? '/poultry/houses?page=0&size=100' : null);
}