import { useEffect, useState } from 'react';
import api from '@/services/api';

const cache = new Map();

/**
 * Returns { supported, loading } — resolves once per url per session.
 * 404 → supported: false. 2xx → supported: true. 401/403 → supported: false.
 * Any other error is treated as "unknown" (supported stays null) so callers
 * can defer until a network retry.
 */
export function useCapability(url) {
    const [state, setState] = useState(() => {
        if (!url) return { supported: false, loading: false };
        if (cache.has(url)) return { supported: cache.get(url), loading: false };
        return { supported: null, loading: true };
    });

    useEffect(() => {
        if (!url) return;
        if (cache.has(url)) {
            setState({ supported: cache.get(url), loading: false });
            return;
        }
        let cancelled = false;
        setState((s) => ({ ...s, loading: true }));
        api.get(url)
            .then(() => {
                if (cancelled) return;
                cache.set(url, true);
                setState({ supported: true, loading: false });
            })
            .catch((err) => {
                if (cancelled) return;
                const status = err?.response?.status;
                if (status === 404 || status === 401 || status === 403) {
                    cache.set(url, false);
                    setState({ supported: false, loading: false });
                } else {
                    setState({ supported: null, loading: false });
                }
            });
        return () => { cancelled = true; };
    }, [url]);

    return state;
}