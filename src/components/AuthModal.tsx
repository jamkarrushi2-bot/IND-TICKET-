import React, { useEffect, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ShieldCheck, KeyRound, Smartphone, X, CheckCircle2 } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import type { UserProfileView } from '../types/app';

interface AuthModalProps {
  isOpen: boolean;
  initialTab?: 'login' | 'register' | 'otp' | 'admin';
  preferredLanguage: string;
  onClose: () => void;
  onAuthSuccess: (token: string, user: UserProfileView) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialTab = 'login',
  preferredLanguage,
  onClose,
  onAuthSuccess,
}) => {
  const [tab, setTab] = useState<'login' | 'register' | 'otp' | 'admin'>(initialTab);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [referralCodeUsed, setReferralCodeUsed] = useState('');
  const [otpTarget, setOtpTarget] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtpNotice, setDemoOtpNotice] = useState<string | null>(null);
  const [otpVerifiedMsg, setOtpVerifiedMsg] = useState<string | null>(null);

  // Admin bootstrap/login state
  const [adminClaimed, setAdminClaimed] = useState<boolean>(true);
  const [adminEmail, setAdminEmail] = useState('jamkarrushi2@gmail.com');
  const [adminPasscode, setAdminPasscode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
    setError(null);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen || tab !== 'admin') return;
    fetch('/api/admin/bootstrap-status')
      .then((r) => r.json())
      .then((data: { claimed?: boolean }) => {
        setAdminClaimed(Boolean(data.claimed));
      })
      .catch(() => {});
  }, [isOpen, tab]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const u = cred.user;
      onAuthSuccess('', {
        id: u.uid,
        name: u.displayName || 'IND TICKET Traveler',
        email: u.email || '',
        phone: u.phoneNumber || '',
        role: u.email === 'jamkarrushi2@gmail.com' ? 'admin' : 'user',
        otpVerified: Boolean(u.emailVerified),
        preferredLanguage,
        walletBalanceINR: 0,
        referralCode: `IND${u.uid.slice(0, 5).toUpperCase()}`,
        createdAt: new Date().toISOString(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In could not be completed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign in failed.');
      onAuthSuccess(data.token, data.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password, preferredLanguage, referralCodeUsed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed.');
      onAuthSuccess(data.token, data.user);
      setOtpTarget(phone || email);
      setTab('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async () => {
    setLoading(true);
    setError(null);
    setDemoOtpNotice(null);
    setOtpVerifiedMsg(null);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: otpTarget || email || phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate OTP.');
      if (data.isDemoOtp && data.demoOtpPreview) {
        setDemoOtpNotice(`Demo OTP (SMS gateway not connected): ${data.demoOtpPreview}`);
      } else {
        setDemoOtpNotice(data.message || 'OTP sent.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: otpTarget || email || phone, code: otpCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'OTP verification failed.');
      setOtpVerifiedMsg('OTP verified successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint = adminClaimed ? '/api/admin/login' : '/api/admin/bootstrap-claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: adminEmail, passcode: adminPasscode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Admin authentication failed.');
      onAuthSuccess(data.token, {
        id: 'super_admin_primary',
        name: 'Super Admin',
        email: adminEmail,
        phone: '',
        role: 'admin',
        otpVerified: true,
        preferredLanguage,
        walletBalanceINR: 0,
        referralCode: 'INDADMIN',
        createdAt: new Date().toISOString(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3A]/65 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#0B1F3A] text-white">
          <div>
            <h2 className="text-lg font-bold tracking-tight">IND TICKET Access</h2>
            <p className="text-xs text-slate-300">Secure account, OTP verification, and admin access</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg text-xs font-semibold">
            {(['login', 'register', 'otp', 'admin'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setTab(item);
                  setError(null);
                }}
                className={`py-2 rounded-md transition-colors whitespace-nowrap capitalize cursor-pointer ${
                  tab === item ? 'bg-white text-[#0B1F3A] shadow-sm' : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {item === 'admin' ? 'Admin' : item === 'otp' ? 'OTP' : item === 'register' ? 'Sign Up' : 'Sign In'}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {tab === 'login' && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-slate-300 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                <span>Continue with Google</span>
              </button>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="h-px flex-1 bg-slate-200" />
                <span>or email & password</span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>
              <form onSubmit={handleLogin} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="traveler@example.com"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132F54] transition-colors cursor-pointer"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
            </>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rohan Sharma"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rohan@example.com"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile (+91)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+919876543210"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Referral Code (Optional)</label>
                <input
                  type="text"
                  value={referralCodeUsed}
                  onChange={(e) => setReferralCodeUsed(e.target.value)}
                  placeholder="INDXXXXXX"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132F54] transition-colors cursor-pointer"
              >
                {loading ? 'Creating account...' : 'Create Account & Verify OTP'}
              </button>
            </form>
          )}

          {tab === 'otp' && (
            <div className="space-y-3">
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                <Smartphone className="w-4 h-4 text-[#0B1F3A] shrink-0 mt-0.5" />
                <span>Request a 6-digit OTP to verify your mobile number or email. When no SMS provider is connected, a Demo OTP is shown for verification testing.</span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number or Email</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={otpTarget}
                    onChange={(e) => setOtpTarget(e.target.value)}
                    placeholder="+919876543210 or email"
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    disabled={loading}
                    className="px-3 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B1F3A] rounded-lg hover:bg-[#c59f2a] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Send OTP
                  </button>
                </div>
              </div>
              {demoOtpNotice && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-mono text-amber-900">
                  {demoOtpNotice}
                </div>
              )}
              {otpVerifiedMsg && (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{otpVerifiedMsg}</span>
                </div>
              )}
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">6-Digit OTP</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full px-3 py-2 text-sm font-mono tracking-widest border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132F54] transition-colors cursor-pointer"
                >
                  Verify OTP
                </button>
              </form>
            </div>
          )}

          {tab === 'admin' && (
            <form onSubmit={handleAdminSubmit} className="space-y-3">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
                <KeyRound className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>
                  {adminClaimed
                    ? 'Enter your Super Admin passcode (or sign in via Google with the owner email).'
                    : 'First-run Admin Setup: Claim your Super Admin passcode now (stored securely with scrypt hashing on the server).'}
                </span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {adminClaimed ? 'Super Admin Passcode' : 'Create Super Admin Passcode (min 8 chars)'}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  placeholder="Enter secure passcode"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132F54] transition-colors cursor-pointer"
              >
                {adminClaimed ? 'Sign In to Super Admin' : 'Claim Super Admin Access'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
