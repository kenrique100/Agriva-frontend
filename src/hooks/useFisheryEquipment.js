import { useFetch } from './useFetch';

/**
 * @param {object} opts
 * @param {number|null} opts.page   — null disables the request
 * @param {number} opts.size        — backend caps at 100
 */
export function useFisheryEquipment({ page = 0, size = 20 } = {}) {
    if (page == null) return useFetch(null);
    return useFetch(
        `/fishery/equipment?page=${page}&size=${size}`,
        { keepPreviousData: true }
    );
}

export function useFisheryEquipmentOne(id) {
    return useFetch(id ? `/fishery/equipment/${id}` : null);
}