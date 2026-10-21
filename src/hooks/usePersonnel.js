import { useFetch } from './useFetch';

export function usePersonnelList(status) {
    const url = status ? `/personnel?status=${status}` : '/personnel';
    return useFetch(url);
}

export function usePersonnel(id) {
    return useFetch(id ? `/personnel/${id}` : null);
}

export function useOwnPersonnel() {
    return useFetch('/personnel/me');
}