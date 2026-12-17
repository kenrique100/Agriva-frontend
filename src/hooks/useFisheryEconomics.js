import { useFetch } from './useFetch';

/**
 * @param {string} pondId
 * @param {string} from — YYYY-MM-DD
 * @param {string} to   — YYYY-MM-DD
 */
export function useFisheryEconomics(pondId, from, to) {
    if (!pondId || !from || !to) return useFetch(null);
    const qs = new URLSearchParams({ from, to }).toString();
    return useFetch(`/fishery/ponds/${pondId}/economics?${qs}`);
}