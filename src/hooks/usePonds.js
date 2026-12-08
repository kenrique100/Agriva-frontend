import { useFetch } from './useFetch';

/**
 * @param {object} opts
 * @param {number|null} opts.page   — null disables the request (F-02)
 * @param {number}      opts.size
 * @param {boolean}     opts.includeStock
 * @param {boolean|null} opts.active
 * @param {string}      opts.search
 */
export function usePonds({
                             page = 0,
                             size = 20,
                             includeStock = true,
                             active = null,
                             search = '',
                         } = {}) {
    if (page == null) return useFetch(null);

    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('size', String(size));
    if (includeStock) params.set('includeStock', 'true');
    if (active === true || active === false) params.set('active', String(active));
    if (search && search.trim()) params.set('search', search.trim());

    return useFetch(`/fishery/ponds?${params.toString()}`, { keepPreviousData: true });
}

export function usePond(id) {
    return useFetch(id ? `/fishery/ponds/${id}` : null);
}

export function usePondStock(pondId) {
    return useFetch(pondId ? `/fishery/ponds/${pondId}/stock` : null);
}