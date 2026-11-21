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

// Helper to fetch all harvests by iterating over cycles (since no global endpoint exists)
export function useRecentHarvests(cycles) {
    const fetchHarvests = async () => {
        if (!cycles || cycles.length === 0) return [];
        const harvestedCycles = cycles.filter(c => c.status === 'HARVESTED').slice(0, 10);

        const promises = harvestedCycles.map(c =>
            fetch(`/api/v1/crops/cycles/${c.id}/harvests`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('agriva_token')}` }
            }).then(res => res.json()).then(data => data.map(h => ({ ...h, cropCycleName: `${c.cropName} - ${c.fieldName}` })))
                .catch(() => [])
        );

        const results = await Promise.all(promises);
        return results.flat().sort((a, b) => new Date(b.harvestDate) - new Date(a.harvestDate));
    };

    // In a real app, use a proper state/effect hook here. For simplicity in UI mapping:
    return { fetchHarvests };
}