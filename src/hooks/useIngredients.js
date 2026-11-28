import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '@/services/api';
import { useFetch } from './useFetch';

export function useIngredients(page = 0, size = 20) {
    const list  = useFetch(`/feeding/ingredients?page=${page}&size=${size}`);
    const stats = useFetch('/feeding/staging/ingredients/stats');

    const ingredients = useMemo(() => {
        const body = list.data;
        if (Array.isArray(body)) return body;
        if (Array.isArray(body?.content)) return body.content;
        if (Array.isArray(body?.items)) return body.items;
        if (Array.isArray(body?.data)) return body.data;
        return [];
    }, [list.data]);

    const pending = (stats.data?.PENDING ?? 0) + (stats.data?.RETRYING ?? 0);
    const polling = pending > 0;

    useEffect(() => {
        if (!polling) return undefined;
        const iv = setInterval(() => {
            list.refetch();
            stats.refetch();
        }, 5_000);
        return () => clearInterval(iv);
    }, [polling, list.refetch, stats.refetch]);

    const refetch = () => { list.refetch(); stats.refetch(); };

    return {
        ingredients,
        stats: stats.data,
        loading: list.loading,
        error: list.error,
        refetch,
        polling,
    };
}

export function useIngredient(id) {
    return useFetch(id ? `/feeding/ingredients/${id}` : null);
}

export function useAdjustIngredientStock() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const adjust = useCallback(async (ingredientId, payload) => {
        setSubmitting(true);
        setError(null);
        try {
            const { data } = await api.put(
                `/feeding/ingredients/${ingredientId}/stock`,
                payload
            );
            return data;
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err.message ||
                'Failed to adjust stock.'
            );
            throw err;
        } finally {
            setSubmitting(false);
        }
    }, []);

    return { adjust, submitting, error };
}

export function useWriteOffIngredientStock() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const writeOff = useCallback(async (ingredientId, payload) => {
        setSubmitting(true);
        setError(null);
        try {
            const { data } = await api.post(
                `/feeding/ingredients/${ingredientId}/stock/writeoff`,
                payload
            );
            return data;
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err.message ||
                'Failed to write off stock.'
            );
            throw err;
        } finally {
            setSubmitting(false);
        }
    }, []);

    return { writeOff, submitting, error };
}

export function useIngredientStockAdjustments(
    ingredientId,
    page = 0,
    size = 20,
    enabled = true
) {
    return useFetch(
        enabled && ingredientId
            ? `/feeding/ingredients/${ingredientId}/stock/adjustments?page=${page}&size=${size}`
            : null,
        { keepPreviousData: true }
    );
}