import { useCallback, useState } from 'react';
import api from '@/services/api';
import { useFetch } from './useFetch';

export function useForecasts(page = 0, size = 20) {
    return useFetch(`/feeding/forecasts?page=${page}&size=${size}`, { keepPreviousData: true });
}

export function useForecast(id) {
    return useFetch(id ? `/feeding/forecasts/${id}` : null);
}

export function useUpdateForecast() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const update = useCallback(async (id, payload) => {
        setSubmitting(true);
        setError(null);
        try {
            const { data } = await api.put(`/feeding/forecasts/${id}`, payload);
            return data;
        } catch (err) {
            const msg = err?.response?.data?.message
                || err?.response?.data?.error
                || err.message
                || 'Failed to update forecast.';
            setError(msg);
            throw err;
        } finally {
            setSubmitting(false);
        }
    }, []);

    return { update, submitting, error };
}

export function useDeleteForecast() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const remove = useCallback(async (id) => {
        setSubmitting(true);
        setError(null);
        try {
            await api.delete(`/feeding/forecasts/${id}`);
        } catch (err) {
            const msg = err?.response?.data?.message
                || err?.response?.data?.error
                || err.message
                || 'Failed to delete forecast.';
            setError(msg);
            throw err;
        } finally {
            setSubmitting(false);
        }
    }, []);

    return { remove, submitting, error };
}

/**
 * Stage 4 / F3: one-click "produce feed from forecast".
 * The backend creates BOTH a formulation (linked to the forecast) and a batch,
 * in a single transaction. Idempotency-Key protects against retries.
 */
export function useProduceFromForecast() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const produce = useCallback(async (forecastId, payload) => {
        setSubmitting(true);
        setError(null);
        try {
            const idempotencyKey = payload.idempotencyKey || generateUuid();
            const { data } = await api.post(
                `/feeding/forecasts/${forecastId}/produce-feed`,
                {
                    formulationName: payload.formulationName || undefined,
                    producedKg: payload.producedKg,
                    productionDate: payload.productionDate,
                    notes: payload.notes,
                },
                { headers: { 'Idempotency-Key': idempotencyKey } }
            );
            return data; // { formulation, feedBatch, replayed }
        } catch (err) {
            const msg = err?.response?.data?.message
                || err?.response?.data?.error
                || err.message
                || 'Failed to produce feed.';
            setError(msg);
            throw err;
        } finally {
            setSubmitting(false);
        }
    }, []);

    return { produce, submitting, error };
}

function generateUuid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    // RFC4122 v4 fallback for older runtimes
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}