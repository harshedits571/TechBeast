import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Shield, Lock, Mail, ArrowRight, Chrome } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { loginWithEmail, loginWithGoogle, role, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Watch for role updates to redirect seamlessly
  React.useEffect(() => {
    if (user && role === 'admin') {
      const from = location.state?.from?.pathname || '/admin';
      navigate(from, { replace: true });
    } else if (user && role === 'customer') {
      setError('Your account does not have administrator privileges.');
      logout();
    }
  }, [user, role, navigate, location, logout]);

  const from = location.state?.from?.pathname || '/admin';

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError('');
      setLoading(true);
      await loginWithEmail(email, password);
      // Let the useEffect handle the navigation once role loads
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed') {
        setError('Email/Password authentication is not enabled in Firebase.');
      } else if (err.code === 'auth/invalid-credential') {
        setError('Incorrect email or password.');
      } else {
        setError('Failed to log in. Please check your credentials.');
      }
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setError('');
      setLoading(true);
      await loginWithGoogle();
      // Let the useEffect handle the navigation once role loads
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed') {
        setError('Google authentication is not enabled in Firebase.');
      } else {
        setError('Failed to log in with Google.');
      }
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#141415] flex items-center justify-center p-4 font-sans text-[#ededed]">
      <div className="w-full max-w-md bg-[#19191b] border border-[#ededed]/8 p-8 rounded-2xl">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 bg-[#232325] border border-[#ededed]/10 rounded-xl flex items-center justify-center mb-4">
            <Shield className="w-5 h-5 text-[#dc2626]" strokeWidth={1.5} />
          </div>
          <h1 className="text-[22px] font-medium tracking-tight text-[#ededed]">Admin portal</h1>
          <p className="text-[13px] text-[#85858b] mt-1">Sign in to manage Tech Beast Hubli</p>
        </div>

        {error && (
          <div className="bg-[#e5484d]/10 border border-[#e5484d]/20 text-[#e5484d] p-3.5 rounded-lg text-[13px] mb-5">
            {error}
          </div>
        )}

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg h-10 pl-10 pr-3.5 text-[14px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/25 transition-colors"
                placeholder="admin@techbeast.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg h-10 pl-10 pr-3.5 text-[14px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/25 transition-colors"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 disabled:cursor-not-allowed text-white h-10 rounded-lg font-medium text-[14px] flex items-center justify-center gap-2 transition-colors mt-2"
          >
            <span>{loading ? 'Signing in...' : 'Sign in'}</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </form>

        <div className="my-6 relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#ededed]/8" />
          </div>
          <div className="relative flex justify-center text-[12px]">
            <span className="bg-[#19191b] px-3 text-[#85858b]">or</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full bg-[#232325] hover:bg-[#2c2c2e] border border-[#ededed]/10 text-[#ededed] h-10 rounded-lg font-medium text-[14px] flex items-center justify-center gap-2.5 transition-colors"
        >
          <Chrome className="w-4 h-4 text-[#a1a1a6]" strokeWidth={1.5} />
          <span>Continue with Google</span>
        </button>

        <div className="mt-6 text-center text-[12px] text-[#85858b]">
          Tech Beast Hubli · &copy; {new Date().getFullYear()}
        </div>
      </div>
    </div>
  );
}
