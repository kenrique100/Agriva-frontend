import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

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

            // Dev mode helper: Show the token if the backend returned it
            if (response.data.resetToken) {
                setMessage(prev => `${prev} \n\n [DEV ONLY] Your Token: ${response.data.resetToken}`);
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to send reset email.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="text-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Reset your password</h3>
                <p className="text-sm text-gray-500 mt-1">
                    Enter your email address and we'll send you a link to reset your password.
                </p>
            </div>

            {error && <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg border border-red-100">{error}</div>}
            {message && (
                <div className="text-green-700 text-sm bg-green-50 p-3 rounded-lg border border-green-100 whitespace-pre-wrap">
                    {message}
                </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit}>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                    <input
                        type="email"
                        required
                        className="input-field"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="master@farm.com"
                    />
                </div>

                <button type="submit" disabled={loading} className="w-full btn-primary py-2.5">
                    {loading ? 'Sending...' : 'Send Reset Link'}
                </button>
            </form>

            <div className="text-sm text-center mt-4">
                <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">
                    Back to Login
                </Link>
            </div>
        </div>
    );
}