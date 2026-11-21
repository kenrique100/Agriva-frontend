import { useFetch } from './useFetch';

export function useSalaryList(personnelId, page = 0, size = 20) {
    let url = `/salaries?page=${page}&size=${size}`;
    if (personnelId) url += `&personnelId=${personnelId}`;
    return useFetch(url, { keepPreviousData: true });
}

export function useSalary(id) {
    return useFetch(id ? `/salaries/${id}` : null);
}

export function useActiveInvestment() {
    return useFetch('/investments/active');
}