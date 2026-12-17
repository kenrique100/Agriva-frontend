import { useCallback, useState } from 'react';
import api from '@/services/api';

const FILE_PREFIX = {
    mortality: 'mortality',
    samples: 'growth-samples',
    treatments: 'treatments',
    harvests: 'harvests',
};

const localTimestamp = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return (
        `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
        `-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
    );
};

function parseFilenameFromHeader(contentDisposition, endpoint) {
    if (contentDisposition) {
        // Handles both: attachment; filename="..." and filename=...
        const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(contentDisposition);
        if (m && m[1]) return m[1].trim();
    }
    return `fishery-${FILE_PREFIX[endpoint] || endpoint}-${localTimestamp()}.csv`;
}

async function readBlobError(blob) {
    if (!blob) return 'Unknown error';
    try {
        const text = await blob.text();
        if (!text) return 'Empty error response from server.';
        try {
            const json = JSON.parse(text);
            return json.message || json.error || text.slice(0, 200);
        } catch {
            return text.slice(0, 200);
        }
    } catch {
        return 'Unknown error';
    }
}

function triggerDownload(blob, filename) {
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
}

export function useFisheryExports() {
    const [loading, setLoading] = useState(false);

    const exportCsv = useCallback(async ({ endpoint, from = null, to = null }) => {
        if (!endpoint) throw new Error('Export endpoint is required.');
        setLoading(true);

        try {
            const params = new URLSearchParams();
            if (from) params.set('from', from);
            if (to) params.set('to', to);
            const qs = params.toString();
            const url = `/fishery/${endpoint}/export${qs ? `?${qs}` : ''}`;

            const res = await api.get(url, { responseType: 'blob' });

            const cd =
                res.headers?.['content-disposition'] ||
                res.headers?.['Content-Disposition'];
            const filename = parseFilenameFromHeader(cd, endpoint);

            const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8' });
            triggerDownload(blob, filename);

            return { filename, size: blob.size };
        } catch (err) {
            const data = err?.response?.data;
            let message;
            if (data instanceof Blob) {
                message = await readBlobError(data);
            } else if (data?.message) {
                message = data.message;
            } else if (typeof data === 'string' && data) {
                message = data;
            } else {
                message = err?.message || 'Failed to export.';
            }
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    return { loading, exportCsv };
}