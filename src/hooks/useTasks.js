import { useFetch } from './useFetch';

export function useTaskList(personnelId) {
    const url = personnelId
        ? `/tasks?personnelId=${personnelId}`
        : '/tasks';
    return useFetch(url);
}

export function useTask(id) {
    return useFetch(id ? `/tasks/${id}` : null);
}

export function useProductivity(personnelId) {
    return useFetch(personnelId ? `/tasks/productivity/${personnelId}` : null);
}