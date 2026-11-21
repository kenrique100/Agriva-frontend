import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

const api = axios.create({
    baseURL: API_BASE,
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
});

const PUBLIC_AUTH_PATHS = [
    '/users/login',
    '/users/refresh',
    '/users/register/master',
    '/users/forgot-password',
    '/users/reset-password',
];

const isPublicAuthPath = (url = '') =>
    PUBLIC_AUTH_PATHS.some(p => url === p || url.startsWith(p + '/'));

export const TOKEN_KEY   = 'agriva_token';
export const REFRESH_KEY = 'agriva_refresh';
export const USER_KEY    = 'agriva_user';

export const getAccessToken  = () => localStorage.getItem(TOKEN_KEY);
export const getRefreshToken = () => localStorage.getItem(REFRESH_KEY);

export const clearPersistedSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
};

let onAuthFailure = () => {};
export const setAuthFailureHandler = (fn) => { onAuthFailure = fn; };

export const persistSession = (auth) => {
    if (!auth?.token || !auth?.refreshToken) {
        throw new Error('Malformed auth response — missing tokens');
    }
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(REFRESH_KEY, auth.refreshToken);

    const stored = {
        userId: auth.userId ?? undefined,
        email: auth.email,
        username: auth.username,
        role: auth.role,
        farmId: auth.farmId,
        farmName: auth.farmName ?? null,
        preferredCurrency: auth.preferredCurrency || 'XAF',
    };
    localStorage.setItem(USER_KEY, JSON.stringify(stored));
    return stored;
};

let refreshingPromise = null;

const refreshAccessToken = () => {
    if (refreshingPromise) return refreshingPromise;
    const rt = getRefreshToken();
    if (!rt) return Promise.reject(new Error('No refresh token available'));

    refreshingPromise = axios
        .post(`${API_BASE}/users/refresh`, { refreshToken: rt }, { timeout: 15000 })
        .then(({ data }) => {
            if (!data?.token || !data?.refreshToken) {
                throw new Error('Malformed refresh response');
            }
            localStorage.setItem(TOKEN_KEY, data.token);
            localStorage.setItem(REFRESH_KEY, data.refreshToken);
            if (data.email) {
                const prev = (() => {
                    try { return JSON.parse(localStorage.getItem(USER_KEY) || '{}'); }
                    catch { return {}; }
                })();
                localStorage.setItem(USER_KEY, JSON.stringify({
                    userId: data.userId ?? prev.userId,
                    email: data.email,
                    username: data.username ?? prev.username,
                    role: data.role ?? prev.role,
                    farmId: data.farmId ?? prev.farmId,
                    farmName: data.farmName ?? prev.farmName,
                    preferredCurrency: data.preferredCurrency ?? prev.preferredCurrency ?? 'XAF',
                }));
            }
            return data.token;
        })
        .finally(() => { refreshingPromise = null; });

    return refreshingPromise;
};

api.interceptors.request.use((config) => {
    const token = getAccessToken();
    if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
    }
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
        if (typeof config.headers?.delete === 'function') {
            config.headers.delete('Content-Type');
        } else if (config.headers) {
            delete config.headers['Content-Type'];
            delete config.headers['content-type'];
        }
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const status = error.response?.status;
        const config = error.config || {};

        // Handle Rate Limiting / IP Blacklisting (New Backend Feature)
        if (status === 429) {
            const retryAfter = error.response?.headers?.['retry-after'] || 60;
            // Format time nicely if it's over 60 seconds
            const timeMsg = retryAfter >= 60
                ? `${Math.ceil(retryAfter / 60)} minutes`
                : `${retryAfter} seconds`;

            error.message = `Too many requests. Your IP is temporarily blocked. Please try again in ${timeMsg}.`;
            return Promise.reject(error);
        }

        const isPublic = isPublicAuthPath(config.url);
        if (status === 401 && !config._retried && !isPublic) {
            config._retried = true;
            try {
                const newToken = await refreshAccessToken();
                config.headers = {
                    ...(config.headers || {}),
                    Authorization: `Bearer ${newToken}`,
                };
                return api(config);
            } catch {
                clearPersistedSession();
                onAuthFailure();   // Callback to AuthContext to redirect to login
                return Promise.reject(error);
            }
        }
        return Promise.reject(error);
    }
);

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
        const retryAfter = err?.response?.headers?.['retry-after'] || 60;
        const timeMsg = retryAfter >= 60
            ? `${Math.ceil(retryAfter / 60)} minutes`
            : `${retryAfter} seconds`;
        return `Too many requests. Your IP is temporarily blocked. Please try again in ${timeMsg}.`;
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

export default api;