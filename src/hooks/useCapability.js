import { useEffect, useState } from 'react';
import api from '@/services/api';

const cache = new Map();
// Shared in-flight map: concurrent mounts with the same URL share one request.
const inFlight = new Map();

function fetchCapability(url) {
    if (inFlight.has(url)) return inFlight.get(url);

    const promise = api.get(url)
        .then(() => {
            cache.set(url, true);
            return true;
        })
        .catch((err) => {
            const status = err?.response?.status;
            if (status === 404 || status === 401 || status === 403) {
                cache.set(url, false);
                return false;
            }
            return null; // transient error — caller can retry on next mount
        })
        .finally(() => {
            inFlight.delete(url);
        });

    inFlight.set(url, promise);
    return promise;
}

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
        fetchCapability(url).then((result) => {
            if (cancelled) return;
            setState({ supported: result, loading: false });
        });
        return () => { cancelled = true; };
    }, [url]);

    return state;
}