import api from '@/services/api';

/**
 * Load every page of a finance collection using the API's supported page size.
 * The finance API currently limits page size to 10.
 */
export async function fetchAllFinanceRecords(resource) {
    const first = await api.get(resource, { params: { page: 0, size: 10 } });
    const firstPage = first.data || {};
    const firstRecords = Array.isArray(firstPage.content) ? firstPage.content : [];
    const totalPages = Math.max(1, Number(firstPage.totalPages) || 1);

    if (totalPages === 1) return firstRecords;

    const remainingPages = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, index) =>
            api.get(resource, { params: { page: index + 1, size: 10 } })
        )
    );

    return [
        ...firstRecords,
        ...remainingPages.flatMap((response) =>
            Array.isArray(response.data?.content) ? response.data.content : []
        ),
    ];
}
