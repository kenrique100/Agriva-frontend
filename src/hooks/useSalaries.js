import { useFetch } from './useFetch';

export function useActiveInvestment() {
    return useFetch('/investments/active');
}