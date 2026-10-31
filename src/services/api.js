import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

const api = axios.create({
    baseURL: API_BASE,
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
});

// Paths that must NOT trigger the refresh-on-401 logic (they would recurse).
const PUBLIC_AUTH_PATHS = [
    '/users/login',
    '/users/refresh',
    '/users/register/master',
    '/users/forgot-password',
    '/users/reset-password',
];

const isPublicAuthPath = (url = '') =>
    PUBLIC_AUTH_PATHS.some(p => url === p || url.startsWith(p + '/'));

// ---- Storage keys (single source of truth) ----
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

/**
 * Persist a full session from a login / register / refresh response.
 * Shape matches com.agriva.model.dto.auth.AuthResponse.
 */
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

// ---- Single-flight refresh ----
let refreshingPromise = null;

const refreshAccessToken = () => {
    if (refreshingPromise) return refreshingPromise;

    const rt = getRefreshToken();
    if (!rt) return Promise.reject(new Error('No refresh token available'));

    // Use the raw axios (no interceptors) to avoid recursion.
    refreshingPromise = axios
        .post(`${API_BASE}/users/refresh`, { refreshToken: rt }, { timeout: 15000 })
        .then(({ data }) => {
            if (!data?.token || !data?.refreshToken) {
                throw new Error('Malformed refresh response');
            }
            localStorage.setItem(TOKEN_KEY, data.token);
            localStorage.setItem(REFRESH_KEY, data.refreshToken);
            // Refresh may rotate preferredCurrency / farmName — keep the cache fresh.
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

// ---- Request interceptor ----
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

// ---- Response interceptor: 429 surface + 401 refresh-retry ----
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const status = error.response?.status;
        const config = error.config || {};

        // 429: enrich the error so callers/extractErrorMessage can show Retry-After.
        if (status === 429) {
            const retryAfter = error.response?.headers?.['retry-after'];
            error.message = `Too many requests. Try again in ${retryAfter || 60}s.`;
            return Promise.reject(error);
        }

        // 401: try one refresh. Skip if the request was already retried or is a
        // public auth endpoint (login/refresh/register/etc.).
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
                if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
                    window.location.href = '/login';
                }
                return Promise.reject(error);
            }
        }

        return Promise.reject(error);
    }
);

export default api;