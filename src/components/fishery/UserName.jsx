import { useFarmUsersMap } from '@/hooks/useFarmUsersMap';
import { useAuth } from '@/context/AuthContext';

export default function UserName({ id, name }) {
    const { user } = useAuth();
    const map = useFarmUsersMap(user?.farmId);

    if (name) return <span>{name}</span>;
    if (!id) return <span className="text-muted-foreground">—</span>;
    return <span>{map.get(id) || 'User'}</span>;
}