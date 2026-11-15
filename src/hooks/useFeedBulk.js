import api from '@/services/api';
import { useFetch } from './useFetch';

/**
 * Staging list URLs per stream.
 * `feeding` streams live under /feeding/staging/*; crop streams under /crops/cycles/staging/*.
 */
const STAGING_PATHS = {
    ingredients:  '/feeding/staging/ingredients',
    formulations: '/feeding/staging/formulations',
    productions:  '/feeding/staging/productions',
    feedings:     '/feeding/staging/feedings',
    cropCycles:   '/crops/cycles/staging',   // crop cycle staging (single endpoint)
};

/** Bulk upload URLs per stream. */
const BULK_PATHS = {
    ingredients:  '/feeding/bulk/ingredients',
    formulations: '/feeding/bulk/formulations',
    productions:  '/feeding/bulk/productions',
    feedings:     '/feeding/bulk/feedings',
    fields:       '/crops/fields/bulk',
    crops:        '/crops/catalog/bulk',
    cropCycles:   '/crops/cycles/bulk',
};

/** Stats URLs per stream — crops use a single stats endpoint. */
const STATS_PATHS = {
    ingredients:  '/feeding/staging/ingredients/stats',
    formulations: '/feeding/staging/formulations/stats',
    productions:  '/feeding/staging/productions/stats',
    feedings:     '/feeding/staging/feedings/stats',
    cropCycles:   '/crops/cycles/staging/stats',
};

export function useStagedRows(stream, page = 0, size = 20, status = null) {
    const base = STAGING_PATHS[stream];
    if (!base) return useFetch(null);

    const params = new URLSearchParams({ page, size });
    if (status) params.set('status', status);
    return useFetch(`${base}?${params.toString()}`);
}

export function useStagingStats(stream) {
    const base = STATS_PATHS[stream];
    return useFetch(base || null);
}

/**
 * Upload one Excel file for one stream.
 * Returns { totalRows, created, queued, failed, results[] }.
 */
export async function uploadBulkFile(stream, file) {
    const path = BULK_PATHS[stream];
    if (!path) throw new Error(`Unknown stream: ${stream}`);

    const form = new FormData();
    form.append('file', file);

    const res = await api.post(path, form);
    return res.data;
}