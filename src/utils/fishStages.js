export const STAGE_BANDS = [
    { code: 'FRY',        label: 'Fry',               minG: 0,   maxG: 5   },
    { code: 'FINGERLING', label: 'Fingerling',        minG: 5,   maxG: 50  },
    { code: 'JUVENILE',   label: 'Juvenile',          minG: 50,  maxG: 200 },
    { code: 'GROWER',     label: 'Grower',            minG: 200, maxG: 500 },
    { code: 'ADULT',      label: 'Adult / Finisher',  minG: 500, maxG: null },
];

export const STAGE_CODES = STAGE_BANDS.map((b) => b.code);

export function stageForWeight(avgWeightG) {
    const w = Number(avgWeightG);
    if (!Number.isFinite(w) || w < 0) return null;
    for (const b of STAGE_BANDS) {
        if (b.maxG == null) return b.code;
        if (w < b.maxG) return b.code;
    }
    return null;
}

export function stageLabel(code) {
    const found = STAGE_BANDS.find((b) => b.code === code);
    return found ? found.label : (code || '—');
}