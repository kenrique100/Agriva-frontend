
export const formatCurrency = (amount, currency = 'XAF') => {
    if (amount === undefined || amount === null) return '';
    const currencyStr = typeof currency === 'string' ? currency : currency?.name || 'XAF';
    try {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currencyStr }).format(amount);
    } catch {
        return `${amount} ${currencyStr}`;
    }
};

export const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
    });
};

export const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
};

export const formatDuration = (isoDuration) => {
    if (!isoDuration) return '—';
    const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(isoDuration);
    if (!match) return isoDuration;
    const [, h, m] = match;
    const parts = [];
    if (h) parts.push(`${h}h`);
    if (m) parts.push(`${m}m`);
    return parts.length ? parts.join(' ') : '0m';
};

export const getFileUrl = (filename) => {
    if (!filename) return null;
    const apiBase = import.meta.env.VITE_API_URL || '/api/v1';
    const base = apiBase.endsWith('/') ? apiBase.slice(0, -1) : apiBase;
    return `${base}/files/${encodeURIComponent(filename)}`;
};

export const extractErrorMessage = (err, fallback = 'Something went wrong') => {
    const status = err?.response?.status;
    if (status === 429) {
        const retryAfter = err?.response?.headers?.['retry-after'];
        return `Too many requests. Try again in ${retryAfter || 60}s.`;
    }

    const data = err?.response?.data;
    if (!data) return err?.message || fallback;
    if (typeof data === 'string') return data;
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
    if (Array.isArray(data.errors) && data.errors.length) return data.errors.join(', ');
    if (typeof data === 'object' && !Array.isArray(data)) {
        const parts = Object.entries(data)
            .filter(([k, v]) => typeof v === 'string' && !['path', 'status', 'timestamp'].includes(k))
            .map(([k, v]) => `${k}: ${v}`);
        if (parts.length) return parts.join(', ');
    }
    return fallback;
};

export const shortId = (id) => (id ? String(id).slice(0, 8) : '—');