import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '@/utils/formatters';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Mail, LockKeyhole, Eye, EyeOff, AlertCircle } from 'lucide-react';

export default function Login() {
    const [emailOrUsername, setEmailOrUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setSubmitting(true);
        setError('');
        try {
            await login(emailOrUsername, password);
            navigate('/dashboard', { replace: true });
        } catch (err) {
            // Handles 429 Rate Limit / IP Blocking and generic 401 errors securely
            setError(extractErrorMessage(err, 'Invalid username or password.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="text-center">
                <h2 className="text-2xl font-bold text-gray-900">Welcome back</h2>
                <p className="text-sm text-gray-500 mt-1">Sign in to manage your farm.</p>
            </div>

            {error && (
                <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-100 flex items-start gap-2">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="space-y-1.5">
                    <label className="block text-sm font-semibold text-gray-700">Email or username</label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <Input
                            type="text"
                            required
                            className="pl-10 h-11"
                            value={emailOrUsername}
                            onChange={(e) => setEmailOrUsername(e.target.value)}
                            placeholder="you@farm.com or username"
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                        <label className="block text-sm font-semibold text-gray-700">Password</label>
                        <Link to="/forgot-password" className="text-sm font-medium text-primary-600 hover:text-primary-700">
                            Forgot password?
                        </Link>
                    </div>
                    <div className="relative">
                        <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <Input
                            type={showPassword ? 'text' : 'password'}
                            required
                            className="pl-10 pr-10 h-11"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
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

                <Button type="submit" disabled={submitting} className="w-full h-11 bg-primary-800 hover:bg-primary-900 text-white">
                    {submitting ? 'Signing in…' : 'Sign in'}
                </Button>
            </form>

            <div className="text-sm text-center text-gray-500">
                New to Agriva?{' '}
                <Link to="/register" className="font-semibold text-primary-600 hover:text-primary-700">
                    Create a farm account
                </Link>
            </div>
        </div>
    );
}