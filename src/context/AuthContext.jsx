import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api, {
    persistSession,
    clearPersistedSession,
    setAuthFailureHandler,
    TOKEN_KEY,
    REFRESH_KEY,
    USER_KEY,
} from '../services/api';
import { setDefaultCurrency } from '../utils/formatters';

const AuthContext = createContext(null);
const EMPTY_USER = null;

const mergeProfile = (profile, stored) => ({
    userId:            profile.userId ?? stored.userId,
    email:             profile.email ?? stored.email,
    username:          profile.username ?? stored.username,
    role:              profile.role ?? stored.role,
    farmId:            profile.farmId ?? stored.farmId,
    farmName:          profile.farmName ?? stored.farmName ?? null,
    // GET /users/me is authoritative now that the backend returns this field.
    preferredCurrency: profile.preferredCurrency ?? stored.preferredCurrency ?? 'XAF',
});

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(EMPTY_USER);
    const [loading, setLoading] = useState(true);
    const bootstrapRan = useRef(false);
    const navigate = useNavigate();

    useEffect(() => {
        setDefaultCurrency(user?.preferredCurrency || 'XAF');
    }, [user?.preferredCurrency]);

    useEffect(() => {
        setAuthFailureHandler(() => {
            setUser(null);
            navigate('/login', { replace: true });
        });
    }, [navigate]);

    const writeUser = useCallback((next) => {
        setUser(next);
        if (next) localStorage.setItem(USER_KEY, JSON.stringify(next));
        else localStorage.removeItem(USER_KEY);
    }, []);

    const updateLocalUser = useCallback((partial) => {
        const currencyChanged = Boolean(
            partial?.preferredCurrency && partial.preferredCurrency !== user?.preferredCurrency
        );
        setUser((prev) => {
            const next = { ...(prev || {}), ...partial };
            try { localStorage.setItem(USER_KEY, JSON.stringify(next)); } catch { /* ignore */ }
            return next;
        });
        if (currencyChanged) {
            window.dispatchEvent(new CustomEvent('agriva:currency-changed', {
                detail: { currency: partial.preferredCurrency },
            }));
        }
    }, [user?.preferredCurrency]);

    useEffect(() => {
        if (bootstrapRan.current) return;
        bootstrapRan.current = true;

        (async () => {
            const token = localStorage.getItem(TOKEN_KEY);
            const refresh = localStorage.getItem(REFRESH_KEY);
            if (!token || !refresh) { setLoading(false); return; }

            let stored = {};
            try { stored = JSON.parse(localStorage.getItem(USER_KEY) || '{}'); }
            catch { stored = {}; }

            try {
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

    const login = async (emailOrUsername, password) => {
        const { data } = await api.post('/users/login', { emailOrUsername, password });
        const stored = persistSession(data);
        setUser(stored);
        return stored;
    };

    const adoptSession = (auth) => {
        const stored = persistSession(auth);
        setUser(stored);
        return stored;
    };

    const logout = async ({ skipServer = false } = {}) => {
        if (!skipServer) {
            try { await api.post('/users/logout'); } catch { /* server may be down */ }
        }
        clearPersistedSession();
        setUser(null);
    };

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
        <AuthContext.Provider value={{ user, login, adoptSession, logout, refreshUser, updateLocalUser, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
