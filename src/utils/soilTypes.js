export const SOIL_TYPES = [
    { value: 'SANDY',            label: 'Sandy' },
    { value: 'CLAY',             label: 'Clay' },
    { value: 'LOAMY',            label: 'Loamy' },
    { value: 'SILTY',            label: 'Silty' },
    { value: 'PEATY',            label: 'Peaty' },
    { value: 'CHALKY',           label: 'Chalky' },
    { value: 'SILT',             label: 'Silt' },
    { value: 'SANDY_LOAM',       label: 'Sandy Loam' },
    { value: 'CLAY_LOAM',        label: 'Clay Loam' },
    { value: 'SILT_LOAM',        label: 'Silt Loam' },
    { value: 'SANDY_CLAY',       label: 'Sandy Clay' },
    { value: 'SILTY_CLAY',       label: 'Silty Clay' },
    { value: 'SANDY_CLAY_LOAM',  label: 'Sandy Clay Loam' },
    { value: 'SILTY_CLAY_LOAM',  label: 'Silty Clay Loam' },
    { value: 'OTHER',            label: 'Other' },
];

export const soilTypeLabel = (value) =>
    SOIL_TYPES.find(s => s.value === value)?.label || value || '—';