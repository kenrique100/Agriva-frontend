import api from '@/services/api';
import { useFetch } from './useFetch';

/**
 * Staging list URLs per stream. The backend exposes all 4 under the same
 * `/feeding/staging/*` prefix — only the final segment differs.
 */
const STAGING_PATHS = {
    ingredients:  '/feeding/staging/ingredients',
    formulations: '/feeding/staging/formulations',
    productions:  '/feeding/staging/productions',
    feedings:     '/feeding/staging/feedings',
};

/** Bulk upload URLs per stream. */
const BULK_PATHS = {
    ingredients:  '/feeding/bulk/ingredients',
    formulations: '/feeding/bulk/formulations',
    productions:  '/feeding/bulk/productions',
    feedings:     '/feeding/bulk/feedings',
};

/**
 * Paginated staged rows for one stream.
 *
 * @param {'ingredients'|'formulations'|'productions'|'feedings'} stream
 * @param {number} page
 * @param {number} size
 * @param {string|null} status  one of PENDING|RETRYING|MOVED|FAILED, or null
 */
export function useStagedRows(stream, page = 0, size = 20, status = null) {
    const base = STAGING_PATHS[stream];
    if (!base) {
        // Unknown stream — return a disabled fetch
        return useFetch(null);
    }
    let url = `${base}?page=${page}&size=${size}`;
    if (status) url += `&status=${status}`;
    return useFetch(url);
}

/**
 * Stats map for one stream: { PENDING, RETRYING, MOVED, FAILED }
 */
export function useStagingStats(stream) {
    const base = STAGING_PATHS[stream];
    return useFetch(base ? `${base}/stats` : null);
}

/**
 * Upload one Excel file for one stream.
 * Returns FeedBulkUploadResponse: { totalRows, queued, failed, results[] }.
 * Throws on network / 4xx / 5xx errors — caller decides how to display.
 */
export async function uploadBulkFile(stream, file) {
    const path = BULK_PATHS[stream];
    if (!path) throw new Error(`Unknown stream: ${stream}`);

    const form = new FormData();
    form.append('file', file);

    const res = await api.post(path, form);
    return res.data;
}