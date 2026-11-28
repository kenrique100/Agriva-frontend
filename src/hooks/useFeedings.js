import { useFetch } from './useFetch';

export function useFeedings(
    page = 0,
    size = 20,
    consumerType = null,
    consumerId = null,
    enabled = true
) {
    const url = !enabled || (consumerId && !consumerType)
        ? null
        : (() => {
            let u = `/feeding/feedings?page=${page}&size=${size}`;
            if (consumerType) u += `&consumerType=${consumerType}`;
            if (consumerId)   u += `&consumerId=${consumerId}`;
            return u;
        })();

    return useFetch(url, { keepPreviousData: true });
}

export function usePondOptions(enabled = true) {
    return useFetch(enabled ? '/fishery/ponds?page=0&size=100' : null);
}

export function useHouseOptions(enabled = true) {
    return useFetch(enabled ? '/poultry/houses?page=0&size=100' : null);
}