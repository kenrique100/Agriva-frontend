import { createContext, useContext, useState, useEffect, useRef } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const bootstrapRan = useRef(false);

    useEffect(() => {
        if (bootstrapRan.current) return;
        bootstrapRan.current = true;

        const bootstrap = async () => {
            const token = localStorage.getItem('agriva_token');
            const storedRaw = localStorage.getItem('agriva_user');

            if (!token || !storedRaw) {
                setLoading(false);
                return;
            }

            let stored = {};
            try { stored = JSON.parse(storedRaw); } catch { stored = {}; }

            try {
                // FIX: validate token with the server on mount so revoked/expired
                // tokens don't keep a stale user "logged in" until their first API call.
                const response = await api.get('/users/me');
                const profile = response.data;

                const userData = {
                    email:             profile.email,
                    username:          profile.username,
                    role:              profile.role,
                    farmId:            profile.farmId,
                    farmName:          stored.farmName || null,
                    preferredCurrency: profile.preferredCurrency,
                };

                localStorage.setItem('agriva_user', JSON.stringify(userData));
                setUser(userData);
            } catch (err) {
                localStorage.removeItem('agriva_token');
                localStorage.removeItem('agriva_user');
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        bootstrap();
    }, []);

    const login = async (emailOrUsername, password) => {
        const response = await api.post('/users/login', { emailOrUsername, password });
        const { token, email, username, role, farmId, farmName, preferredCurrency } = response.data;

        const userData = { email, username, role, farmId, farmName, preferredCurrency };

        localStorage.setItem('agriva_token', token);
        localStorage.setItem('agriva_user', JSON.stringify(userData));
        setUser(userData);

        return response.data;
    };

    const logout = async () => {
        try {
            await api.post('/users/logout');
        } catch (e) {
            console.error('Logout failed', e);
        } finally {
            localStorage.removeItem('agriva_token');
            localStorage.removeItem('agriva_user');
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);