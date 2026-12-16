import { useFetch } from './useFetch';

export function useWaterReadings(pondId, { page = 0, size = 20, from, to } = {}) {
    if (!pondId || page == null) return useFetch(null);

    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('size', String(size));
    if (from) params.set('from', from);
    if (to) params.set('to', to);

    return useFetch(
        `/fishery/ponds/${pondId}/water/readings?${params.toString()}`,
        { keepPreviousData: true }
    );
}

export function useLatestWaterReading(pondId) {
    return useFetch(
        pondId ? `/fishery/ponds/${pondId}/water/readings/latest` : null
    );
}