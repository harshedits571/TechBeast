import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { X, Chrome } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { loginWithGoogle, user } = useAuth();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  if (user) {
    onClose();
    return null;
  }

  const handleGoogleAuth = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle();
      onClose();
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed') {
        setError('Google authentication is not enabled in Firebase Console.');
      } else if (err.code === 'auth/popup-closed-by-user') {
        setError('');
      } else {
        setError(err.message || 'Google sign-in failed.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-xl border border-[#171717]/10 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-[#737373] hover:text-[#171717] hover:bg-[#f4f4f5] rounded-lg transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <div className="mb-6">
          <h2 className="text-[20px] font-medium text-[#171717]">Sign in to Tech Beast</h2>
          <p className="text-[#525252] mt-1 text-[14px]">
            Track orders and speed up checkout
          </p>
        </div>

        {error && (
          <div className="bg-[#dc2626]/8 text-[#dc2626] p-3 rounded-lg text-[13px] mb-5 border border-[#dc2626]/15">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={loading}
          className="w-full bg-[#171717] hover:bg-[#262626] disabled:opacity-50 text-white font-medium h-11 rounded-lg flex items-center justify-center gap-2.5 text-[14px] transition-colors"
        >
          <Chrome className="w-4 h-4" strokeWidth={1.5} />
          <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
        </button>

        <p className="text-[12px] text-[#737373] mt-5 leading-relaxed">
          By signing in, you agree to our Terms & Conditions and Privacy Policy.
        </p>
      </div>
    </div>
  );
}
