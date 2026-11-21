export const CYCLE_STATUS_COLORS = {
    PLANNED: 'bg-blue-50 text-blue-700 border-blue-200',
    PLANTED: 'bg-blue-50 text-blue-700 border-blue-200',
    GROWING: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    HARVESTED: 'bg-purple-50 text-purple-700 border-purple-200',
    FAILED: 'bg-red-50 text-red-700 border-red-200',
};

export function getDaysLeft(expectedHarvestDate) {
    if (!expectedHarvestDate) return 0;
    const today = new Date();
    const harvest = new Date(expectedHarvestDate);
    const diffTime = harvest - today;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function calculateProgress(plantingDate, expectedHarvestDate) {
    if (!plantingDate || !expectedHarvestDate) return 0;
    const start = new Date(plantingDate).getTime();
    const end = new Date(expectedHarvestDate).getTime();
    const now = Date.now();

    if (now >= end) return 100;
    if (now <= start) return 0;

    return Math.round(((now - start) / (end - start)) * 100);
}