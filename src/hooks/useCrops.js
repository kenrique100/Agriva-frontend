import { useState, useCallback } from 'react';
import { useFetch } from './useFetch';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';

export function useCrops() {
    return useFetch('/crops/catalog');
}

// Backwards-compatible alias used by CropCatalog.jsx
export const useCropCatalog = useCrops;

export function useFields() {
    return useFetch('/crops/fields');
}

export function useCropCycles() {
    return useFetch('/crops/cycles');
}

export function useCycleDetails(id) {
    return useFetch(id ? `/crops/cycles/${id}` : null);
}

export function useCycleActivities(id) {
    return useFetch(id ? `/crops/cycles/${id}/activities` : null);
}

export function useCycleStagingStats() {
    return useFetch('/crops/cycles/staging/stats');
}

/* ---------------------------- AI suggestion hooks ---------------------------- */

export function useDaysToHarvestSuggestion() {
    const [suggestion, setSuggestion] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchSuggestion = useCallback(async (payload) => {
        setLoading(true);
        setError(null);
        try {
            const res = await api.post('/crops/ai/days-to-harvest', payload);
            setSuggestion(res.data);
            return res.data;
        } catch (err) {
            const msg = extractErrorMessage(err, 'Failed to get AI suggestion');
            setError(msg);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    const reset = useCallback(() => {
        setSuggestion(null);
        setError(null);
    }, []);

    return { suggestion, loading, error, fetchSuggestion, reset };
}

export function useHarvestDateSuggestion() {
    const [suggestion, setSuggestion] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchSuggestion = useCallback(async (payload) => {
        setLoading(true);
        setError(null);
        try {
            const res = await api.post('/crops/ai/harvest-date', payload);
            setSuggestion(res.data);
            return res.data;
        } catch (err) {
            const msg = extractErrorMessage(err, 'Failed to get AI suggestion');
            setError(msg);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    const reset = useCallback(() => {
        setSuggestion(null);
        setError(null);
    }, []);

    return { suggestion, loading, error, fetchSuggestion, reset };
}