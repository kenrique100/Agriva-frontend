import { useFetch } from './useFetch';

export function usePersonnelList(status, page = 0, size = 20) {
    let url = `/personnel?page=${page}&size=${size}`;
    if (status) url += `&status=${status}`;
    return useFetch(url, { keepPreviousData: true });
}

export function usePersonnel(id) {
    return useFetch(id ? `/personnel/${id}` : null);
}

export function useOwnPersonnel() {
    return useFetch('/personnel/me');
}