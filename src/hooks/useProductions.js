import { useCallback, useState } from 'react';
import api from '@/services/api';
import { useFetch } from './useFetch';

export function useProductions(page = 0, size = 20, enabled = true) {
    return useFetch(enabled ? `/feeding/productions?page=${page}&size=${size}` : null);
}

export function useFarmStore(enabled = true) {
    return useFetch(enabled ? '/feeding/store' : null);
}

export function useAdjustStore() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const adjust = useCallback(async (payload) => {
        setSubmitting(true); setError(null);
        try {
            const { data } = await api.put('/feeding/store', payload);
            return data;
        } catch (err) {
            setError(err?.response?.data?.message
                || err?.response?.data?.error
                || err.message
                || 'Failed to adjust store.');
            throw err;
        } finally { setSubmitting(false); }
    }, []);

    return { adjust, submitting, error };
}

export function useApplyStoreDelta() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const apply = useCallback(async (payload) => {
        setSubmitting(true); setError(null);
        try {
            const { data } = await api.post('/feeding/store/adjust', payload);
            return data;
        } catch (err) {
            setError(err?.response?.data?.message
                || err?.response?.data?.error
                || err.message
                || 'Failed to apply store adjustment.');
            throw err;
        } finally { setSubmitting(false); }
    }, []);

    return { apply, submitting, error };
}

export function useStoreAdjustments(page = 0, size = 20, enabled = true) {
    return useFetch(
        enabled ? `/feeding/store/adjustments?page=${page}&size=${size}` : null,
        { keepPreviousData: true }
    );
}