import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Eye,
  EyeOff,
  IdCard,
  Lock,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import AuthBrandPanel from '../components/AuthBrandPanel';
import ColdStartBanner from '../components/ColdStartBanner';
import { useAuth } from '../context/AuthContext';

const ROLE_META = {
  STAFF: {
    label: 'Staff / Faculty',
    subtitle: 'Enter your university-issued Login ID and password.',
    idLabel: 'Username / Login ID',
    placeholder: 'Emp ID',
    cta: 'Login to Portal',
    route: '/staff/dashboard',
  },
  COORDINATOR: {
    label: 'Audit Coordinator',
    subtitle: 'Enter your IQAC Coordinator Login ID and password.',
    idLabel: 'Coordinator Login ID',
    placeholder: 'Emp ID',
    cta: 'Login as Audit Coordinator',
    route: '/coordinator/dashboard',
  },
  DEAN: {
    label: 'Dean',
    subtitle: 'Enter your Dean Login ID and password.',
    idLabel: 'Dean Login ID',
    placeholder: 'Emp ID',
    cta: 'Login as Dean',
    route: '/dean/dashboard',
  },
};

const ROLE_ORDER = ['STAFF', 'COORDINATOR', 'DEAN'];

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [role, setRole] = useState('STAFF');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const meta = ROLE_META[role];

  const handleSwitchRole = () => {
    setRole((prev) => {
      const idx = ROLE_ORDER.indexOf(prev);
      return ROLE_ORDER[(idx + 1) % ROLE_ORDER.length];
    });
    setError('');
  };

  const routeForRole = (userRole) => {
    if (userRole === 'COORDINATOR' || userRole === 'ADMIN') return '/coordinator/dashboard';
    if (userRole === 'DEAN') return '/dean/dashboard';
    return '/staff/dashboard';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedId = identifier.trim();
    if (!trimmedId || !password) {
      setError('Please enter both your Login ID and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({
        identifier: trimmedId,
        password,
        role,
        rememberMe,
      });
      navigate(routeForRole(user.role), { replace: true });
    } catch (err) {
      const detail =
        err.response?.data?.non_field_errors?.[0] ||
        err.response?.data?.detail ||
        'Unable to sign in. Please check your credentials.';
      setError(detail);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#f5f7fa]">
      <div className="lg:col-span-6">
        <AuthBrandPanel />
      </div>

      <main className="lg:col-span-6 flex items-center justify-center p-6 sm:p-8">
        <div className="w-full max-w-[448px] bg-white border border-[#e2e8f0] rounded-[16px] p-8 shadow-xs space-y-6">
          <ColdStartBanner />

          {/* Header */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[24px] font-bold leading-[32px] tracking-[-0.4px] text-[#0f172a]">
                Sign in to Portal
              </h2>
              <button
                type="button"
                onClick={handleSwitchRole}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
              >
                <span>Switch Role</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[14px] leading-[20px] text-[#475569]">
              {meta.subtitle}
            </p>
          </div>

          {/* Role Quick Toggle */}
          <div className="bg-[#f1f5f9] border border-[#e2e8f0] rounded-[8px] p-[5px] grid grid-cols-3 gap-1.5">
            {ROLE_ORDER.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRole(r);
                  setError('');
                }}
                className={`rounded-[6px] py-2.5 px-2 text-[12px] font-medium transition cursor-pointer ${
                  role === r
                    ? 'bg-white text-[#4b00fb] shadow-xs'
                    : 'text-[#475569] hover:text-[#0f172a]'
                }`}
              >
                {ROLE_META[r].label}
              </button>
            ))}
          </div>

          {error && (
            <div className="rounded-[8px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-identifier"
                className="block text-[12px] font-medium text-[#0f172a]"
              >
                {meta.idLabel}
              </label>
              <div className="relative">
                <IdCard className="w-[18px] h-[18px] text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={meta.placeholder}
                  className="w-full rounded-[8px] border border-[#e2e8f0] bg-white pl-10 pr-3.5 py-2.5 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#4b00fb] focus:outline-none focus:ring-2 focus:ring-[#4b00fb]/15"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-[12px] font-medium text-[#0f172a]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-[18px] h-[18px] text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-[8px] border border-[#e2e8f0] bg-white pl-10 pr-10 py-2.5 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#4b00fb] focus:outline-none focus:ring-2 focus:ring-[#4b00fb]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-[18px] h-[18px]" />
                  ) : (
                    <Eye className="w-[18px] h-[18px]" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2 text-[12px] text-[#475569] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-[#cbd5e1] accent-[#4b00fb] cursor-pointer"
                />
                <span>Remember me</span>
              </label>
              <Link
                to="/forgot-password"
                className="text-[12px] font-medium text-[#4b00fb] hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-3 text-[14px] font-medium text-white transition cursor-pointer"
            >
              <LogIn className="w-[18px] h-[18px]" />
              <span>{submitting ? 'Signing in...' : meta.cta}</span>
            </button>
          </form>

          {/* Footer */}
          <div className="border-t border-[#e2e8f0] pt-4 flex items-center justify-between text-[12px]">
            <div className="inline-flex items-center gap-2 text-[#475569]">
              <ShieldCheck className="w-4 h-4 text-[#0d9488]" />
              <span>Role-based credentials enforced</span>
            </div>
            <Link
              to="/signup"
              className="inline-flex items-center gap-1 font-medium text-[#2864b4] hover:underline"
            >
              <BadgeCheck className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
