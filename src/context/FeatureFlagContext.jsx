import { createContext, useContext, useMemo } from 'react';

const DEFAULT_FLAGS = {
    feeding: {
        enabled: true,
        ingredients: true,
        forecast: true,
        formulation: true,
        production: true,
        consumption: true,
        bulk: true,
        aiFormulation: true,
    },
    fishery: {
        enabled: true,
        treatments: true,
        mortality: true,
        growthSamples: true,
        water: true,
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