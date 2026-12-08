import { daysBetween, todayLocal } from './dates';

export const SAMPLE_STALE_DAYS = 14;

/**
 * @param {object} pond - pond with { active, stock, lastSampleAt?, treatments? }
 * @returns {'healthy'|'needsSampling'|'withdrawal'|'inactive'}
 */
export function deriveFisheryStatus(pond) {
    if (!pond) return 'inactive';
    if (pond.active === false) return 'inactive';

    if (pond.inWithdrawal === true) return 'withdrawal';

    const hasStock = Number(pond?.stock?.totalQuantity || 0) > 0;
    if (!hasStock) return 'healthy';

    if (pond.lastSampleAt) {
        const age = daysBetween(pond.lastSampleAt, todayLocal());
        if (age != null && age >= SAMPLE_STALE_DAYS) return 'needsSampling';
    } else {
        return 'needsSampling';
    }

    return 'healthy';
}

export const STATUS_LABEL = {
    healthy: 'Healthy',
    needsSampling: 'Needs sampling',
    withdrawal: 'In withdrawal',
    inactive: 'Inactive',
};