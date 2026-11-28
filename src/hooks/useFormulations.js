import { useCallback, useState } from 'react';
import api from '@/services/api';
import { useFetch } from './useFetch';

export function useFormulations(page = 0, size = 20) {
    return useFetch(
        `/feeding/formulations?page=${page}&size=${size}`,
        { keepPreviousData: true }
    );
}

export function useFormulation(id) {
    return useFetch(id ? `/feeding/formulations/${id}` : null);
}

export function useDeleteFormulation() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const remove = useCallback(async (id) => {
        setSubmitting(true);
        setError(null);
        try {
            await api.delete(`/feeding/formulations/${id}`);
        } catch (err) {
            const msg =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err.message ||
                'Failed to delete formulation.';
            setError(msg);
            throw err;
        } finally {
            setSubmitting(false);
        }
    }, []);

    return { remove, submitting, error };
}