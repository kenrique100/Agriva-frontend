export const formatCurrency = (amount, currency = 'XAF') => {
    if (amount === undefined || amount === null) return '';
    const currencyStr = typeof currency === 'string' ? currency : currency?.name || 'XAF';
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currencyStr,
    }).format(amount);
};

export const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
};

/**
 * Absolute-URL for a stored receipt.
 * IMPORTANT: default matches api.js — relative path, so Vite proxy
 * (dev) and Nginx proxy (prod) handle it transparently.
 */
export const getFileUrl = (filename) => {
    if (!filename) return null;
    const apiBase = import.meta.env.VITE_API_URL || '/api/v1';
    const base = apiBase.endsWith('/') ? apiBase.slice(0, -1) : apiBase;
    return `${base}/files/${encodeURIComponent(filename)}`;
};