import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CURRENCIES } from '@/utils/currencies';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export default function Settings() {
    const { user, refreshUser } = useAuth();
    const [profile, setProfile] = useState({
        email: user?.email || '',
        username: user?.username || '',
        preferredCurrency: user?.preferredCurrency || 'XAF',
    });
    const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
    const [msg, setMsg] = useState(null);
    const [busy, setBusy] = useState(false);

    const showMsg = (type, text) => {
        setMsg({ type, text });
        setTimeout(() => setMsg(null), 5000);
    };

    const saveProfile = async () => {
        setBusy(true);
        try {
            await api.put('/users/me', profile);
            await refreshUser();
            showMsg('success', 'Profile updated.');
        } catch (e) {
            showMsg('error', extractErrorMessage(e, 'Failed to save profile'));
        } finally { setBusy(false); }
    };

    const changePassword = async () => {
        setBusy(true);
        try {
            await api.put('/users/change-password', pwd);
            setPwd({ currentPassword: '', newPassword: '' });
            showMsg('success', 'Password changed. Existing sessions will expire on next request.');
        } catch (e) {
            showMsg('error', extractErrorMessage(e, 'Failed to change password'));
        } finally { setBusy(false); }
    };

    return (
        <div className="max-w-3xl space-y-6 mx-auto">
            <div>
                <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
                <p className="text-sm text-gray-500 mt-1">
                    Manage your account, security, and preferences.
                </p>
            </div>

            {msg && (
                <div role="status" className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${
                    msg.type === 'success'
                        ? 'border-green-200 bg-green-50 text-green-800'
                        : 'border-red-200 bg-red-50 text-red-800'
                }`}>
                    {msg.type === 'success'
                        ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                        : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span>{msg.text}</span>
                </div>
            )}

            <Tabs defaultValue="profile">
                <TabsList>
                    <TabsTrigger value="profile">Profile</TabsTrigger>
                    <TabsTrigger value="password">Security</TabsTrigger>
                </TabsList>

                <TabsContent value="profile">
                    <Card>
                        <CardHeader><CardTitle>Profile information</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Email</label>
                                <Input type="email" value={profile.email}
                                       onChange={e => setProfile({ ...profile, email: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Username</label>
                                <Input value={profile.username}
                                       onChange={e => setProfile({ ...profile, username: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Preferred currency</label>
                                <select
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={profile.preferredCurrency}
                                    onChange={e => setProfile({ ...profile, preferredCurrency: e.target.value })}>
                                    {CURRENCIES.map(c =>
                                        <option key={c.code} value={c.code}>{c.code} — {c.label}</option>
                                    )}
                                </select>
                            </div>
                            <div className="flex justify-end pt-2">
                                <Button onClick={saveProfile} disabled={busy}>
                                    {busy ? 'Saving…' : 'Save changes'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="password">
                    <Card>
                        <CardHeader><CardTitle>Change password</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Current password</label>
                                <Input type="password" value={pwd.currentPassword}
                                       onChange={e => setPwd({ ...pwd, currentPassword: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">New password (min 12 characters)</label>
                                <Input type="password" minLength={12} value={pwd.newPassword}
                                       onChange={e => setPwd({ ...pwd, newPassword: e.target.value })} />
                            </div>
                            <div className="flex justify-end pt-2">
                                <Button onClick={changePassword} disabled={busy}>
                                    {busy ? 'Updating…' : 'Change password'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}