import { useFetch } from './useFetch';

export function useFisheryReference() {
    return useFetch('/fishery/reference', { keepPreviousData: true });
}