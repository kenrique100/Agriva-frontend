import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../services/api';

export function useFetch(url) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const hasLoadedRef = useRef(false);

    const fetchData = useCallback(async () => {
        if (!url) {
            setLoading(false);
            setData(null);
            hasLoadedRef.current = false;
            return;
        }

        if (!hasLoadedRef.current) {
            setLoading(true);
        }

        try {
            const response = await api.get(url);
            setData(response.data);
            hasLoadedRef.current = true;
            setError(null);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                err.message
            );
        } finally {
            setLoading(false);
        }
    }, [url]);

    useEffect(() => {
        hasLoadedRef.current = false;
        fetchData();
    }, [fetchData]);

    return { data, loading, error, refetch: fetchData };
}