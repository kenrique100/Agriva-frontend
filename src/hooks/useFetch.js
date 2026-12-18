import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import api from '@/services/api';

export function useFetch(url, options = {}) {
    const { keepPreviousData = false, skip = false } = options;

    const [data, setData]       = useState(null);
    const [loading, setLoading] = useState(!!url && !skip);
    const [error, setError]     = useState(null);
    const [tick, setTick]       = useState(0);
    const requestIdRef = useRef(0);

    // Refetch all GET-backed views after a user changes their display currency.
    useEffect(() => {
        const refreshForCurrency = () => setTick((value) => value + 1);
        window.addEventListener('agriva:currency-changed', refreshForCurrency);
        return () => window.removeEventListener('agriva:currency-changed', refreshForCurrency);
    }, []);

    useEffect(() => {
        if (skip || !url) {
            if (!keepPreviousData) setData(null);
            setLoading(false);
            setError(null);
            return undefined;
        }

        const requestId = ++requestIdRef.current;
        const controller = new AbortController();

        setLoading(true);
        setError(null);
        if (!keepPreviousData) setData(null);

        api.get(url, { signal: controller.signal })
            .then((res) => {
                if (requestId !== requestIdRef.current) return;
                setData(res.data);
            })
            .catch((err) => {
                if (requestId !== requestIdRef.current) return;
                // Axios wraps aborts as CanceledError — ignore them.
                if (axios.isCancel?.(err) || err?.name === 'CanceledError'
                    || err?.code === 'ERR_CANCELED') return;
                setError(err?.response?.data?.message || err?.message || 'Request failed');
                if (!keepPreviousData) setData(null);
            })
            .finally(() => {
                if (requestId !== requestIdRef.current) return;
                setLoading(false);
            });

        return () => {
            controller.abort();
        };
    }, [url, tick, skip, keepPreviousData]);

    const refetch = useCallback(() => setTick((t) => t + 1), []);
    return { data, loading, error, refetch };
}

export default useFetch;