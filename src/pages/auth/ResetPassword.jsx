import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import api from '../../services/api';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LockKeyhole, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { extractErrorMessage } from '@/utils/formatters';

export default function ResetPassword() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');
    const navigate = useNavigate();

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            return setError('Passwords do not match.');
        }
        if (password.length < 12) {
            return setError('Password must be at least 12 characters long.');
        }

        setLoading(true);
        setError('');
        setMessage('');

        try {
            await api.post('/users/reset-password', { token, newPassword: password });
            setMessage('Password reset successfully! Redirecting to login...');
            setTimeout(() => navigate('/login'), 2500);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to reset password. The link may be expired.'));
        } finally {
            setLoading(false);
        }
    };

    if (!token) {
        return (
            <div className="text-center space-y-4">
                <AlertCircle size={40} className="mx-auto text-red-500" />
                <h2 className="text-xl font-bold">Invalid Link</h2>
                <p className="text-gray-500 text-sm">This password reset link is missing or invalid.</p>
                <Link to="/forgot-password" className="text-primary-600 font-semibold hover:underline">
                    Request a new link
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="text-center">
                <h2 className="text-2xl font-bold text-gray-900">Set a new password</h2>
                <p className="text-sm text-gray-500 mt-1">Choose a new password for your account.</p>
            </div>

            {error && (
                <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-100 flex items-start gap-2">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {message && (
                <div className="p-3 bg-green-50 text-green-700 text-sm rounded-lg border border-green-100 flex items-start gap-2">
                    <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                    <span>{message}</span>
                </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="space-y-1.5">
                    <label className="block text-sm font-semibold text-gray-700">New password</label>
                    <div className="relative">
                        <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <Input
                            type={showPassword ? 'text' : 'password'}
                            required
                            className="pl-10 pr-10 h-11"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="At least 12 characters"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="block text-sm font-semibold text-gray-700">Confirm password</label>
                    <div className="relative">
                        <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <Input
                            type={showPassword ? 'text' : 'password'}
                            required
                            className="pl-10 h-11"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Repeat the new password"
                        />
                    </div>
                </div>

                <p className="text-xs text-gray-500">Use at least 12 characters. The reset link expires after a short time.</p>

                <Button type="submit" disabled={loading || !!message} className="w-full h-11 bg-primary-800 hover:bg-primary-900 text-white">
                    {loading ? 'Resetting…' : 'Reset password'}
                </Button>
            </form>

            <div className="text-sm text-center text-gray-500">
                Need a new link?{' '}
                <Link to="/forgot-password" className="font-semibold text-primary-600 hover:text-primary-700">
                    Request again
                </Link>
            </div>
        </div>
    );
}