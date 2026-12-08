import { useFetch } from './useFetch';

export function usePondMovements(pondId, { from = null, to = null, type = null, page = 0, size = 20 } = {}) {
    if (!pondId || page == null) return useFetch(null);
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('size', String(size));
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (type) params.set('type', type);
    return useFetch(`/fishery/ponds/${pondId}/stock/movements?${params.toString()}`, {
        keepPreviousData: true,
    });
}