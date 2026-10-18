import { useFetch } from '../../hooks/useFetch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function AdminUsers() {
    const { data: users, loading } = useFetch('/users/admin/all-users');

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight">All System Users</h2>

            <div className="rounded-md border bg-white shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Email</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead>Farm ID</TableHead>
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
                                    <TableCell>
                                        <Badge variant={u.role === 'ADMIN' ? 'destructive' : u.role === 'MASTER' ? 'default' : 'secondary'}>
                                            {u.role}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">{u.farmId || 'N/A'}</TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}