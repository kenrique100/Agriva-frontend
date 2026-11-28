import { useCallback, useState } from 'react';
import api from '@/services/api';
import { useFetch } from './useFetch';

export function useFields() {
    return useFetch('/crops/fields');
}

export function useCropCatalog() {
    return useFetch('/crops/catalog');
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

export function useCycleStaging(status = null, page = 0, size = 20) {
    const params = new URLSearchParams({ page, size });
    if (status) params.set('status', status);
    return useFetch(`/crops/cycles/staging?${params.toString()}`, { keepPreviousData: true });
}

export function useRecentHarvests(cycles) {
    const fetchHarvests = useCallback(async () => {
        if (!Array.isArray(cycles) || cycles.length === 0) return [];

        const harvested = cycles.filter((c) => c.status === 'HARVESTED').slice(0, 10);
        if (harvested.length === 0) return [];

        const results = await Promise.all(
            harvested.map(async (c) => {
                try {
                    const { data } = await api.get(`/crops/cycles/${c.id}/harvests`);
                    const list = Array.isArray(data) ? data : [];
                    return list.map((h) => ({
                        ...h,
                        cropCycleId: c.id,
                        cycleLabel: `${c.cropName ?? c.crop?.name ?? '—'} — ${c.fieldName ?? c.field?.name ?? '—'}`,
                    }));
                } catch {
                    return [];
                }
            })
        );

        return results
            .flat()
            .sort((a, b) => new Date(b.harvestDate) - new Date(a.harvestDate));
    }, [cycles]);

    return { fetchHarvests };
}

function useMutation(requestFn, fallbackMsg) {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const run = useCallback(
        async (...args) => {
            setSubmitting(true);
            setError(null);
            try {
                const { data } = await requestFn(...args);
                return data;
            } catch (err) {
                setError(
                    err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    err.message ||
                    fallbackMsg
                );
                throw err;
            } finally {
                setSubmitting(false);
            }
        },
        [requestFn, fallbackMsg]
    );

    return { run, submitting, error };
}

/* Fields — MASTER / ADMIN */
export function useCreateField() {
    const m = useMutation((payload) => api.post('/crops/fields', payload), 'Failed to create field.');
    return { create: m.run, submitting: m.submitting, error: m.error };
}

export function useUpdateField() {
    const m = useMutation(
        (id, payload) => api.put(`/crops/fields/${id}`, payload),
        'Failed to update field.'
    );
    return { update: m.run, submitting: m.submitting, error: m.error };
}

export function useDeleteField() {
    const m = useMutation((id) => api.delete(`/crops/fields/${id}`), 'Failed to delete field.');
    return { remove: m.run, submitting: m.submitting, error: m.error };
}

/* Crops catalog — MASTER / ADMIN */
export function useCreateCrop() {
    const m = useMutation((payload) => api.post('/crops/catalog', payload), 'Failed to create crop.');
    return { create: m.run, submitting: m.submitting, error: m.error };
}

export function useUpdateCrop() {
    const m = useMutation(
        (id, payload) => api.put(`/crops/catalog/${id}`, payload),
        'Failed to update crop.'
    );
    return { update: m.run, submitting: m.submitting, error: m.error };
}

export function useDeleteCrop() {
    const m = useMutation((id) => api.delete(`/crops/catalog/${id}`), 'Failed to delete crop.');
    return { remove: m.run, submitting: m.submitting, error: m.error };
}

/* Cycles */
export function useCreateCycle() {
    const m = useMutation((payload) => api.post('/crops/cycles', payload), 'Failed to create cycle.');
    return { create: m.run, submitting: m.submitting, error: m.error };
}

export function useUpdateCycleStatus() {
    const m = useMutation(
        (id, status) => api.patch(`/crops/cycles/${id}/status`, { status }),
        'Failed to update cycle status.'
    );
    return { updateStatus: m.run, submitting: m.submitting, error: m.error };
}

export function useDeleteCycle() {
    const m = useMutation((id) => api.delete(`/crops/cycles/${id}`), 'Failed to delete cycle.');
    return { remove: m.run, submitting: m.submitting, error: m.error };
}

/* Activities */
export function useLogActivity() {
    const m = useMutation(
        (cycleId, payload) => api.post(`/crops/cycles/${cycleId}/activities`, payload),
        'Failed to log activity.'
    );
    return { log: m.run, submitting: m.submitting, error: m.error };
}

export function useUpdateActivity() {
    const m = useMutation(
        (cycleId, activityId, payload) =>
            api.put(`/crops/cycles/${cycleId}/activities/${activityId}`, payload),
        'Failed to update activity.'
    );
    return { update: m.run, submitting: m.submitting, error: m.error };
}

export function useDeleteActivity() {
    const m = useMutation(
        (cycleId, activityId) =>
            api.delete(`/crops/cycles/${cycleId}/activities/${activityId}`),
        'Failed to delete activity.'
    );
    return { remove: m.run, submitting: m.submitting, error: m.error };
}

/* Harvests — backend supports both /harvest and /harvests for POST */
export function useLogHarvest() {
    const m = useMutation(
        (cycleId, payload) => api.post(`/crops/cycles/${cycleId}/harvest`, payload),
        'Failed to log harvest.'
    );
    return { log: m.run, submitting: m.submitting, error: m.error };
}

export function useUpdateHarvest() {
    const m = useMutation(
        (cycleId, harvestId, payload) =>
            api.put(`/crops/cycles/${cycleId}/harvests/${harvestId}`, payload),
        'Failed to update harvest.'
    );
    return { update: m.run, submitting: m.submitting, error: m.error };
}

export function useDeleteHarvest() {
    const m = useMutation(
        (cycleId, harvestId) =>
            api.delete(`/crops/cycles/${cycleId}/harvests/${harvestId}`),
        'Failed to delete harvest.'
    );
    return { remove: m.run, submitting: m.submitting, error: m.error };
}