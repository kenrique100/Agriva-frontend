import { useFetch } from '@/hooks/useFetch.js';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table.jsx";
import { Badge } from "@/components/ui/badge.jsx";

export default function FarmUsers() {
    const { data: users, loading } = useFetch('/users/farm/users');

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight">Farm Users</h2>

            <div className="rounded-md border bg-white shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Email</TableHead>
                            <TableHead>Username</TableHead>
                            <TableHead>Role</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={3} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : !users || users.length === 0 ? (
                            <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground">No users found</TableCell></TableRow>
                        ) : (
                            users.map(u => (
                                <TableRow key={u.userId}>
                                    <TableCell className="font-medium">{u.email}</TableCell>
                                    <TableCell>{u.username || 'N/A'}</TableCell>
                                    <TableCell>
                                        <Badge variant={u.role === 'MASTER' ? 'default' : 'secondary'}>
                                            {u.role}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}