import { useFetch } from './useFetch';

export function useWithdrawal(pondId) {
    return useFetch(
        pondId ? `/fishery/ponds/${pondId}/treatments/withdrawal` : null,
        { keepPreviousData: true }
    );
}