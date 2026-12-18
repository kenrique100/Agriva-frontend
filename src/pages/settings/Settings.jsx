import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CURRENCIES } from '@/utils/currencies';
import { CheckCircle2, AlertCircle, Download, FileSpreadsheet, User, Shield, Database, Eye, EyeOff } from 'lucide-react';

const TABS = [
    { id: 'profile',  name: 'Profile',     icon: User,     desc: 'Manage your personal information and preferences.' },
    { id: 'security', name: 'Security',    icon: Shield,   desc: 'Update your password and secure your account.' },
    { id: 'export',   name: 'Data Export', icon: Database, desc: 'Download your farm data for external use.', masterOnly: true },
];

export default function Settings() {
    const { user, updateLocalUser, logout } = useAuth();
    const navigate = useNavigate();

    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const visibleTabs = TABS.filter((t) => !t.masterOnly || isMaster);

    const [activeTab, setActiveTab] = useState('profile');
    const [profile, setProfile] = useState({
        email: user?.email || '',
        username: user?.username || '',
        preferredCurrency: user?.preferredCurrency || 'XAF',
    });
    useEffect(() => {
        setProfile((current) => ({
            ...current,
            email: user?.email || '',
            username: user?.username || '',
            preferredCurrency: user?.preferredCurrency || 'XAF',
        }));
    }, [user?.email, user?.username, user?.preferredCurrency]);

    const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [msg, setMsg] = useState(null);
    const [busy, setBusy] = useState(false);
    const [exporting, setExporting] = useState(false);

    const showMsg = (type, text) => {
        setMsg({ type, text });
        setTimeout(() => setMsg(null), 5000);
    };

    const saveProfile = async () => {
        if (busy) return;
        setBusy(true);
        try {
            const res = await api.put('/users/me', profile);
            // Keep the persisted profile and active views in sync with the saved currency.
            const updated = res.data || {};
            const savedCurrency = updated.preferredCurrency ?? profile.preferredCurrency;
            updateLocalUser({
                email: updated.email ?? profile.email,
                username: updated.username ?? profile.username,
                preferredCurrency: savedCurrency,
            });
            setProfile((current) => ({ ...current, preferredCurrency: savedCurrency }));
            showMsg('success', 'Profile updated successfully.');
        } catch (e) {
            showMsg('error', extractErrorMessage(e, 'Failed to save profile'));
        } finally { setBusy(false); }
    };

    const changePassword = async () => {
        if (busy) return;
        if (!pwd.currentPassword) { showMsg('error', 'Current password is required.'); return; }
        if (!pwd.newPassword || pwd.newPassword.length < 12) {
            showMsg('error', 'New password must be at least 12 characters.');
            return;
        }
        setBusy(true);
        try {
            await api.put('/users/change-password', pwd);
            setPwd({ currentPassword: '', newPassword: '' });
            showMsg('success', 'Password changed. Please sign in again.');

            // The backend has already revoked every access + refresh token
            // (AuthServiceImpl.changePassword → blacklistAllForUser + revokeAllForUser).
            // Any subsequent API call would 401 and bounce the user mid-task.
            // Log the user out proactively so they land on /login with a clear
            // message instead of getting kicked out on the next click.
            setTimeout(async () => {
                await logout({ skipServer: true });
                navigate('/login', { replace: true });
            }, 1200);
        } catch (e) {
            showMsg('error', extractErrorMessage(e, 'Failed to change password'));
        } finally { setBusy(false); }
    };

    const handleExportData = async () => {
        if (exporting) return;
        setExporting(true);
        try {
            const response = await api.get('/dashboard/farm/export', { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `farm_dashboard_${new Date().toISOString().split('T')[0]}.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            showMsg('success', 'Data exported successfully.');
        } catch (e) {
            showMsg('error', extractErrorMessage(e, 'Failed to export data.'));
        } finally {
            setExporting(false);
        }
    };

    const activeTabMeta = visibleTabs.find((t) => t.id === activeTab) || visibleTabs[0];

    return (
        <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Settings</h1>
                <p className="text-sm text-gray-500 mt-1">Manage your account, security, and data preferences.</p>
            </div>

            {msg && (
                <div role="status" className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${
                    msg.type === 'success'
                        ? 'border-green-200 bg-green-50 text-green-800'
                        : 'border-red-200 bg-red-50 text-red-800'
                }`}>
                    {msg.type === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span>{msg.text}</span>
                </div>
            )}

            <div className="flex flex-col md:flex-row gap-8">
                <aside className="w-full md:w-64 shrink-0">
                    <nav className="space-y-1">
                        {visibleTabs.map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                                    activeTab === tab.id
                                        ? 'bg-[#0B4E2E] text-white shadow-sm'
                                        : 'text-gray-700 hover:bg-gray-100'
                                }`}
                            >
                                <tab.icon className={`h-5 w-5 ${activeTab === tab.id ? 'text-white' : 'text-gray-400'}`} />
                                {tab.name}
                            </button>
                        ))}
                    </nav>
                </aside>

                <div className="flex-1">
                    <Card className="shadow-sm border-gray-200">
                        <CardHeader className="border-b border-gray-100 bg-gray-50/50 pb-4">
                            <CardTitle>{activeTabMeta?.name}</CardTitle>
                            <CardDescription>{activeTabMeta?.desc}</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6">
                            {activeTab === 'profile' && (
                                <div className="space-y-6 max-w-lg">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700">Email Address</label>
                                        <Input type="email" value={profile.email} onChange={e => setProfile({ ...profile, email: e.target.value })} />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700">Username</label>
                                        <Input value={profile.username} onChange={e => setProfile({ ...profile, username: e.target.value })} />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700">Preferred Currency</label>
                                        <select
                                            className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-[#0B4E2E] focus:outline-none focus:ring-1 focus:ring-[#0B4E2E]"
                                            value={profile.preferredCurrency}
                                            onChange={e => setProfile({ ...profile, preferredCurrency: e.target.value })}
                                        >
                                            {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} — {c.label}</option>)}
                                        </select>
                                    </div>
                                    <div className="pt-2">
                                        <Button onClick={saveProfile} disabled={busy} className="bg-[#0B4E2E] hover:bg-[#0D5F3B]">
                                            {busy ? 'Saving…' : 'Save Profile'}
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'security' && (
                                <div className="space-y-6 max-w-lg">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700">Current Password</label>
                                        <div className="relative">
                                            <Input type={showCurrentPassword ? 'text' : 'password'} autoComplete="current-password" value={pwd.currentPassword} onChange={e => setPwd({ ...pwd, currentPassword: e.target.value })} className="pr-11" />
                                            <button type="button" onClick={() => setShowCurrentPassword(v => !v)} aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-[#0B4E2E]">
                                                {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                            </button>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700">New Password</label>
                                        <div className="relative">
                                            <Input type={showNewPassword ? 'text' : 'password'} minLength={12} autoComplete="new-password" value={pwd.newPassword} onChange={e => setPwd({ ...pwd, newPassword: e.target.value })} className="pr-11" />
                                            <button type="button" onClick={() => setShowNewPassword(v => !v)} aria-label={showNewPassword ? 'Hide new password' : 'Show new password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-[#0B4E2E]">
                                                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                            </button>
                                        </div>
                                        <p className="text-xs text-gray-500">Must be at least 12 characters long.</p>
                                    </div>
                                    <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                                        Changing your password will sign you out of every active session.
                                        You'll be redirected to the login page.
                                    </div>
                                    <div className="pt-2">
                                        <Button onClick={changePassword} disabled={busy} className="bg-[#0B4E2E] hover:bg-[#0D5F3B]">
                                            {busy ? 'Updating…' : 'Update Password'}
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'export' && (
                                <div className="space-y-4">
                                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 border rounded-xl bg-gray-50">
                                        <div className="flex items-start gap-4">
                                            <div className="bg-green-100 p-3 rounded-lg shrink-0">
                                                <FileSpreadsheet className="h-6 w-6 text-green-700" />
                                            </div>
                                            <div>
                                                <h4 className="font-semibold text-gray-900">Farm Dashboard Summary (CSV)</h4>
                                                <p className="text-sm text-gray-500 mt-1 max-w-md">Export your farm's total investments, expenses, income, and recent transaction history.</p>
                                            </div>
                                        </div>
                                        <Button onClick={handleExportData} disabled={exporting} variant="outline" className="shrink-0 bg-white w-full sm:w-auto mt-4 sm:mt-0">
                                            <Download className="h-4 w-4 mr-2" />
                                            {exporting ? 'Exporting...' : 'Download Data'}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}