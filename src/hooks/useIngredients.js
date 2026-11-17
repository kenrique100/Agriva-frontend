import { useEffect, useMemo } from 'react';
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
    }, [polling, list.refetch, stats.refetch]);   // eslint-disable-line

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