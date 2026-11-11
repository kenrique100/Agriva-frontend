import { useFetch } from './useFetch';

/**
 * Paginated mortality records for one poultry batch.
 * Backend route: GET /api/v1/poultry/batches/{batchId}/mortality?page&size
 */
export function usePoultryMortality(batchId, page = 0, size = 20) {
    return useFetch(
        batchId
            ? `/poultry/batches/${batchId}/mortality?page=${page}&size=${size}`
            : null
    );
}

/**
 * Paginated weight-sample records for one poultry batch.
 */
export function usePoultryWeights(batchId, page = 0, size = 20) {
    return useFetch(
        batchId
            ? `/poultry/batches/${batchId}/weights?page=${page}&size=${size}`
            : null
    );
}

/**
 * Paginated egg-production records for one poultry batch.
 * Only valid for LAYER and DUCK batches.
 */
export function usePoultryEggs(batchId, page = 0, size = 20) {
    return useFetch(
        batchId
            ? `/poultry/batches/${batchId}/eggs?page=${page}&size=${size}`
            : null
    );
}

/**
 * Feed Conversion Ratio for one batch — either a computed value or a
 * human-readable `note` explaining why it's not computable.
 *
 * Shape (happy path): { fcr, feedConsumedKg, weightGainKg, initialBiomassKg,
 *                       currentBiomassKg, initialCount, currentCount,
 *                       initialAvgWeightG, currentAvgWeightG, from, to, note: null }
 * Shape (not computable): same but { fcr: null, weightGainKg: null, note: "..." }
 */
export function useBatchFcr(batchId) {
    return useFetch(batchId ? `/poultry/batches/${batchId}/fcr` : null);
}