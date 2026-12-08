export const fisheryFixtures = {
    emptyPage: { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, hasNext: false, hasPrev: false },
    pondsWithStock: [
        {
            id: 'p1', farmId: 'f1', name: 'North Pond', location: 'Sector A',
            surfaceAreaM2: 120, depthM: 1.5, active: true, pondType: 'EARTHEN',
            stock: { totalQuantity: 3820, species: ['Tilapia'], averageWeightG: 180, dominantStage: 'GROWER', rows: [] },
            lastSampleAt: '2026-12-01',
        },
        {
            id: 'p2', farmId: 'f1', name: 'East Pond', location: 'Sector B',
            surfaceAreaM2: 80, depthM: 1.2, active: true, pondType: 'EARTHEN',
            stock: { totalQuantity: 1500, species: ['Catfish'], averageWeightG: 320, dominantStage: 'GROWER', rows: [] },
            lastSampleAt: '2026-11-15',
        },
        {
            id: 'p3', farmId: 'f1', name: 'South Pond', location: 'Sector C',
            surfaceAreaM2: 60, depthM: 1.0, active: false, pondType: 'CONCRETE',
            stock: { totalQuantity: 0, species: [], averageWeightG: null, dominantStage: null, rows: [] },
        },
    ],
    summary: {
        activePondCount: 2, pondCount: 3, totalFish: 5320,
        totalBiomassKg: 1167.6, avgWeightG: 228.4,
        mortality30d: 45, mortalityRate30dPct: 0.8,
        pondsInWithdrawal: 0, pondsWithoutRecentSample: 1,
        feedKg30d: 320, perPond: [],
    },
};