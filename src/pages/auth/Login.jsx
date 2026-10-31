import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '@/utils/formatters';

export default function Login() {
    const [emailOrUsername, setEmailOrUsername] = useState('');
    const [password, setPassword] = useState('');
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
            setError(extractErrorMessage(err, 'Failed to login. Check your credentials.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
                <div className="text-red-600 text-sm text-center bg-red-50 p-3 rounded-lg border border-red-100">
                    {error}
                </div>
            )}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email or Username</label>
                <input
                    type="text" required className="input-field"
                    value={emailOrUsername}
                    onChange={(e) => setEmailOrUsername(e.target.value)}
                    placeholder="Enter your email or username"
                />
            </div>
            <div>
                <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-medium text-gray-700">Password</label>
                    <Link to="/forgot-password" className="text-sm font-medium text-primary-600 hover:text-primary-500">
                        Forgot password?
                    </Link>
                </div>
                <input
                    type="password" required className="input-field"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                />
            </div>
            <div>
                <button type="submit" disabled={submitting} className="w-full btn-primary py-2.5">
                    {submitting ? 'Signing in…' : 'Sign in'}
                </button>
            </div>
            <div className="text-sm text-center mt-4">
                <span className="text-gray-600">Don't have a farm? </span>
                <Link to="/register" className="font-medium text-primary-600 hover:text-primary-500">
                    Register as a Master
                </Link>
            </div>
        </form>
    );
}