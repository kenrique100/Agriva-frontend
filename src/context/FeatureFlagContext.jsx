import { createContext, useContext, useMemo } from 'react';

/**
 * Static feature-flag map. Mirrors the current state of the Spring
 * `@ConditionalOnProperty` flags exposed in `application.properties`.
 *
 * The backend feature flags are:
 *   agriva.feeding.ingredients.enabled   = true
 *   agriva.feeding.forecast.enabled      = true
 *   agriva.feeding.formulation.enabled   = true
 *   agriva.feeding.production.enabled    = true
 *   agriva.feeding.consumption.enabled   = true
 *   agriva.feeding.bulk.enabled          = true
 *   agriva.fishery.enabled               = true
 *   agriva.fishery.treatments.enabled    = true
 *   agriva.fishery.mortality.enabled     = true
 *   agriva.fishery.growth-samples.enabled= true
 *   agriva.poultry.enabled               = true
 *   agriva.poultry.mortality.enabled     = true
 *   agriva.poultry.weight-samples.enabled= true
 *   agriva.poultry.egg-records.enabled   = true
 *   agriva.poultry.fcr.enabled           = true
 *   agriva.poultry.health.enabled        = false
 *
 * To change a flag, edit DEFAULT_FLAGS below. When a `/config/features`
 * endpoint exists, replace with a fetch — the rest of the app does not
 * change because consumers only call `isEnabled()`.
 */
const DEFAULT_FLAGS = {
    feeding: {
        enabled: true,
        ingredients: true,
        forecast: true,
        formulation: true,
        production: true,
        consumption: true,
        bulk: true,
    },
    fishery: {
        enabled: true,
        treatments: true,
        mortality: true,
        growthSamples: true,
    },
    poultry: {
        enabled: true,
        mortality: true,
        weightSamples: true,
        eggRecords: true,
        fcr: true,
        health: false, // DR-8c — not implemented yet
    },
};

const FeatureFlagContext = createContext(null);

export function FeatureFlagProvider({ children, overrides }) {
    const flags = useMemo(() => {
        if (!overrides) return DEFAULT_FLAGS;
        // Shallow-merge per module so callers can override individual keys
        return Object.keys(DEFAULT_FLAGS).reduce((acc, key) => {
            acc[key] = { ...DEFAULT_FLAGS[key], ...(overrides[key] || {}) };
            return acc;
        }, {});
    }, [overrides]);

    const isEnabled = useMemo(() => {
        return (moduleName, capability) => {
            const mod = flags[moduleName];
            if (!mod) return false;
            if (mod.enabled !== true) return false;
            if (capability == null) return true;
            return mod[capability] === true;
        };
    }, [flags]);

    const value = useMemo(() => ({ flags, isEnabled }), [flags, isEnabled]);
    return (
        <FeatureFlagContext.Provider value={value}>
            {children}
        </FeatureFlagContext.Provider>
    );
}

export function useFeatureFlags() {
    const ctx = useContext(FeatureFlagContext);
    if (!ctx) {
        // Fail-open with defaults so isolated tests/components don't need the provider
        return {
            flags: DEFAULT_FLAGS,
            isEnabled: (m, c) => {
                const mod = DEFAULT_FLAGS[m];
                if (!mod || mod.enabled !== true) return false;
                return c == null ? true : mod[c] === true;
            },
        };
    }
    return ctx;
}