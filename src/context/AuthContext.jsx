import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import api, {
    persistSession,
    clearPersistedSession,
    TOKEN_KEY,
    REFRESH_KEY,
    USER_KEY,
} from '../services/api';

const AuthContext = createContext(null);

const EMPTY_USER = null;

const mergeProfile = (profile, stored) => ({
    userId:             profile.userId ?? stored.userId,
    email:              profile.email ?? stored.email,
    username:           profile.username ?? stored.username,
    role:               profile.role ?? stored.role,
    farmId:             profile.farmId ?? stored.farmId,
    farmName:           profile.farmName ?? stored.farmName ?? null,
    preferredCurrency:  profile.preferredCurrency ?? stored.preferredCurrency ?? 'XAF',
});

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(EMPTY_USER);
    const [loading, setLoading] = useState(true);
    const bootstrapRan = useRef(false);

    const writeUser = useCallback((next) => {
        setUser(next);
        if (next) localStorage.setItem(USER_KEY, JSON.stringify(next));
        else localStorage.removeItem(USER_KEY);
    }, []);

    useEffect(() => {
        if (bootstrapRan.current) return;
        bootstrapRan.current = true;

        (async () => {
            const token   = localStorage.getItem(TOKEN_KEY);
            const refresh = localStorage.getItem(REFRESH_KEY);

            if (!token || !refresh) {
                setLoading(false);
                return;
            }

            let stored = {};
            try { stored = JSON.parse(localStorage.getItem(USER_KEY) || '{}'); }
            catch { stored = {}; }

            try {
                // /users/me returns AuthenticatedUserInfo (no currency/farmName)
                const { data } = await api.get('/users/me');
                writeUser(mergeProfile(data, stored));
            } catch {
                clearPersistedSession();
                setUser(null);
            } finally {
                setLoading(false);
            }
        })();
    }, [writeUser]);

    /** Normal login flow. */
    const login = async (emailOrUsername, password) => {
        const { data } = await api.post('/users/login', { emailOrUsername, password });
        const stored = persistSession(data);
        setUser(stored);
        return stored;
    };

    /**
     * Adopt an already-obtained session (e.g. right after /register/master).
     * Avoids an extra /login round-trip.
     */
    const adoptSession = (auth) => {
        const stored = persistSession(auth);
        setUser(stored);
        return stored;
    };

    const logout = async () => {
        try { await api.post('/users/logout'); }
        catch { /* best-effort: server may be down */ }
        finally {
            clearPersistedSession();
            setUser(null);
        }
    };

    /** Re-fetch identity — useful after PUT /users/me or role changes. */
    const refreshUser = async () => {
        try {
            const { data } = await api.get('/users/me');
            const stored = (() => {
                try { return JSON.parse(localStorage.getItem(USER_KEY) || '{}'); }
                catch { return {}; }
            })();
            const merged = mergeProfile(data, stored);
            writeUser(merged);
            return merged;
        } catch {
            return null;
        }
    };

    return (
        <AuthContext.Provider value={{ user, login, adoptSession, logout, refreshUser, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);