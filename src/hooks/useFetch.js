import { useCallback, useEffect, useRef, useState } from 'react';
import api from '@/services/api';

export function useFetch(url) {
    const [data, setData]       = useState(null);
    const [loading, setLoading] = useState(!!url);
    const [error, setError]     = useState(null);
    const [tick, setTick]       = useState(0);
    const requestIdRef = useRef(0);

    useEffect(() => {
        if (!url) { setData(null); setLoading(false); setError(null); return; }

        const requestId = ++requestIdRef.current;
        let cancelled = false;
        setLoading(true); setError(null);

        api.get(url)
            .then(res => { if (!cancelled && requestId === requestIdRef.current) setData(res.data); })
            .catch(err => {
                if (cancelled || requestId !== requestIdRef.current) return;
                setError(err?.response?.data?.message || err?.message || 'Request failed');
                setData(null);
            })
            .finally(() => {
                if (cancelled || requestId !== requestIdRef.current) return;
                setLoading(false);
            });

        return () => { cancelled = true; };
    }, [url, tick]);

    const refetch = useCallback(() => setTick(t => t + 1), []);
    return { data, loading, error, refetch };
}

export default useFetch;