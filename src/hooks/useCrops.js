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

export function useCycleStaging(status) {
    const url = status ? `/crops/cycles/staging?status=${status}` : '/crops/cycles/staging';
    return useFetch(url);
}