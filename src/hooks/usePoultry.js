import { useFetch } from './useFetch';

export function usePoultryHouses(page = 0, size = 20) {
    return useFetch(`/poultry/houses?page=${page}&size=${size}`);
}


export function usePoultryHouse(id) {
    return useFetch(id ? `/poultry/houses/${id}` : null);
}

export function useHouseBatches(houseId) {
    return useFetch(houseId ? `/poultry/houses/${houseId}/batches` : null);
}

export function usePoultryBatch(id) {
    return useFetch(id ? `/poultry/batches/${id}` : null);
}