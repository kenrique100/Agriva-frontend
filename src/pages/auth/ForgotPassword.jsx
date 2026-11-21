import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Mail, AlertCircle, CheckCircle2 } from 'lucide-react';
import { extractErrorMessage } from '@/utils/formatters';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setMessage('');
        try {
            const response = await api.post('/users/forgot-password', { email });
            setMessage(response.data.message || 'If an account exists, a reset link has been sent.');
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to send reset email. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="text-center">
                <h2 className="text-2xl font-bold text-gray-900">Forgot your password?</h2>
                <p className="text-sm text-gray-500 mt-1">Enter your email and we will send you a reset link.</p>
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
                    <label className="block text-sm font-semibold text-gray-700">Email</label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <Input
                            type="email"
                            required
                            className="pl-10 h-11"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@farm.com"
                        />
                    </div>
                </div>

                <Button type="submit" disabled={loading} className="w-full h-11 bg-primary-800 hover:bg-primary-900 text-white">
                    {loading ? 'Sending…' : 'Send reset link'}
                </Button>
            </form>

            <div className="text-sm text-center text-gray-500">
                Remembered it?{' '}
                <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700">
                    Back to sign in
                </Link>
            </div>
        </div>
    );
}