import { useFetch } from './useFetch';

export function useSalaryList(personnelId) {
    const url = personnelId
        ? `/salaries?personnelId=${personnelId}`
        : '/salaries';
    return useFetch(url);
}

export function useSalary(id) {
    return useFetch(id ? `/salaries/${id}` : null);
}

export function useActiveInvestment() {
    return useFetch('/investments/active');
}