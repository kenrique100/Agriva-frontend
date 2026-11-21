import { useFetch } from './useFetch';

export function usePoultryMortality(batchId, page = 0, size = 20) {
    return useFetch(
        batchId
            ? `/poultry/batches/${batchId}/mortality?page=${page}&size=${size}`
            : null
    );
}

export function usePoultryWeights(batchId, page = 0, size = 20) {
    return useFetch(
        batchId
            ? `/poultry/batches/${batchId}/weights?page=${page}&size=${size}`
            : null
    );
}

export function usePoultryEggs(batchId, page = 0, size = 20) {
    return useFetch(
        batchId
            ? `/poultry/batches/${batchId}/eggs?page=${page}&size=${size}`
            : null
    );
}

export function useBatchFcr(batchId) {
    return useFetch(batchId ? `/poultry/batches/${batchId}/fcr` : null);
}