import { useFetch } from './useFetch';

export function useTaskList(personnelId, page = 0, size = 20) {
    let url = `/tasks?page=${page}&size=${size}`;
    if (personnelId) url += `&personnelId=${personnelId}`;
    return useFetch(url, { keepPreviousData: true });
}

export function useTask(id) {
    return useFetch(id ? `/tasks/${id}` : null);
}

export function useProductivity(personnelId) {
    return useFetch(personnelId ? `/tasks/productivity/${personnelId}` : null);
}