import { useFetch } from './useFetch';

export function useFisherySummary() {
    return useFetch('/fishery/summary', { keepPreviousData: true });
}