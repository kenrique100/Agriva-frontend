import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const storedUser = localStorage.getItem('agriva_user');
        const token = localStorage.getItem('agriva_token');

        if (storedUser && token) {
            setUser(JSON.parse(storedUser));
        }
        setLoading(false);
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