let defaultCurrency = 'XAF';

export const setDefaultCurrency = (currency) => {
    if (typeof currency === 'string' && /^[A-Z]{3}$/.test(currency)) {
        defaultCurrency = currency;
    }
};

export const getDefaultCurrency = () => defaultCurrency;

export const formatCurrency = (amount, currency = getDefaultCurrency()) => {
    if (amount === undefined || amount === null) return '';
    const currencyStr = typeof currency === 'string'
        ? currency
        : currency?.code || currency?.name || getDefaultCurrency();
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

export const extractErrorMessage = (err, fallback = 'Something went wrong') => {
    const status = err?.response?.status;
    if (status === 429) {
        const retryAfter = err?.response?.headers?.['retry-after'] || 60;
        const timeMsg = retryAfter >= 60 ? `${Math.ceil(retryAfter / 60)} minutes` : `${retryAfter} seconds`;
        return `Too many requests. Try again in ${timeMsg}.`;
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
export const fmtKg = (v) => (v == null ? '—' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 })} kg`);
export const fmtTonne = (v) => (v == null ? '—' : `${(Number(v) / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })} t`);
export const fmtNum = (v) => (v == null ? '—' : Number(v).toLocaleString());
export const fmtPct = (v) => (v == null ? '—' : `${Number(v).toFixed(1)}%`);

export const DEFAULT_REORDER_KG = 100;
export const isLowStock = (qtyKg) => (Number(qtyKg) || 0) < DEFAULT_REORDER_KG;

export const formatNumber = (v, opts = {}) => {
    if (v == null || Number.isNaN(Number(v))) return '—';
    return Number(v).toLocaleString(undefined, opts);
};

export const relativeDays = (isoDate) => {
    if (!isoDate) return '';
    const then = new Date(`${String(isoDate).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(then.getTime())) return '';
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.round((today - then) / 86_400_000);
    if (diff < 0) return `in ${Math.abs(diff)} d`;
    if (diff === 0) return 'today';
    if (diff === 1) return 'yesterday';
    return `${diff} d ago`;
};


/**
 * Format a backend-converted monetary value without ever relabelling an
 * unconverted original amount. The original amount/currency remain the
 * fallback when the exchange rate is unavailable.
 */
export const formatRecordCurrency = (record, originalAmount, convertedAmount, fallbackCurrency) => {
    if (record?.conversionAvailable === true && convertedAmount !== undefined && convertedAmount !== null) {
        return formatCurrency(convertedAmount, record.displayCurrency || getDefaultCurrency());
    }
    return formatCurrency(originalAmount, record?.currency || fallbackCurrency || getDefaultCurrency());
};

export const getRecordDisplayAmount = (record, originalAmount, convertedAmount) => {
    if (record?.conversionAvailable === true && convertedAmount !== undefined && convertedAmount !== null) {
        return Number(convertedAmount);
    }
    return Number(originalAmount || 0);
};
