import { useFetch } from './useFetch';

export function useIngredientCatalog() {
    const res = useFetch('/feeding/catalog/ingredients');
    return { ...res, data: Array.isArray(res.data) ? res.data : [] };
}

export function useSpeciesCatalog(consumerType) {
    const url = consumerType
        ? `/feeding/catalog/species?consumerType=${consumerType}`
        : '/feeding/catalog/species';
    const res = useFetch(url);
    return { ...res, data: Array.isArray(res.data) ? res.data : [] };
}