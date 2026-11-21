import { useCallback, useEffect, useRef, useState } from 'react';
import api from '@/services/api';

export function useFetch(url, options = {}) {
    const { keepPreviousData = false, skip = false } = options;

    const [data, setData]       = useState(null);
    const [loading, setLoading] = useState(!!url && !skip);
    const [error, setError]     = useState(null);
    const [tick, setTick]       = useState(0);
    const requestIdRef = useRef(0);

    useEffect(() => {
        if (skip || !url) {
            if (!keepPreviousData) setData(null);
            setLoading(false);
            setError(null);
            return;
        }

        const requestId = ++requestIdRef.current;
        let cancelled = false;

        setLoading(true);
        setError(null);
        if (!keepPreviousData) setData(null);

        api.get(url)
            .then(res => {
                if (cancelled || requestId !== requestIdRef.current) return;
                setData(res.data);
            })
            .catch(err => {
                if (cancelled || requestId !== requestIdRef.current) return;
                setError(err?.response?.data?.message || err?.message || 'Request failed');
                if (!keepPreviousData) setData(null);
            })
            .finally(() => {
                if (cancelled || requestId !== requestIdRef.current) return;
                setLoading(false);
            });

        return () => { cancelled = true; };
    }, [url, tick, skip, keepPreviousData]);

    const refetch = useCallback(() => setTick(t => t + 1), []);
    return { data, loading, error, refetch };
}

export default useFetch;