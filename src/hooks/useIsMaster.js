import { useAuth } from '@/context/AuthContext';

export function useIsMaster() {
    const { user } = useAuth();
    return user?.role === 'MASTER' || user?.role === 'ADMIN';
}