import api from '@/services/api';

/**
 * The backend's /api/v1/files/{name} endpoint now requires Authorization.
 * A plain <a href> link therefore returns 401 — every receipt / picture
 * must be fetched as a blob and opened in a new tab from a blob URL.
 */
export async function openProtectedFile(filename) {
    if (!filename) return;
    try {
        const res = await api.get(`/files/${encodeURIComponent(filename)}`, {
            responseType: 'blob',
        });
        const mime = res.headers?.['content-type'] || 'application/octet-stream';
        const blob = new Blob([res.data], { type: mime });
        const blobUrl = window.URL.createObjectURL(blob);
        const win = window.open(blobUrl, '_blank');
        if (!win) window.alert('Please allow pop-ups to view the file.');
        setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
    } catch (err) {
        window.alert('Failed to open file. It may have been deleted or you may lack access.');
    }
}