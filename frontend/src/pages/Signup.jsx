import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  IdCard,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import AuthBrandPanel from '../components/AuthBrandPanel';
import ColdStartBanner from '../components/ColdStartBanner';
import { useAuth } from '../context/AuthContext';

export default function Signup() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [role, setRole] = useState('COORDINATOR');
  const [fullName, setFullName] = useState('');
  const [loginId, setLoginId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        full_name: fullName,
        login_id: loginId,
        email,
        role,
        password,
        confirm_password: confirmPassword,
      });
      if (user.role === 'COORDINATOR' || user.role === 'ADMIN') {
        navigate('/coordinator/dashboard', { replace: true });
      } else if (user.role === 'DEAN') {
        navigate('/dean/dashboard', { replace: true });
      } else {
        navigate('/staff/dashboard', { replace: true });
      }
    } catch (err) {
      const data = err.response?.data;
      if (data && typeof data === 'object') {
        const firstKey = Object.keys(data)[0];
        const msg = Array.isArray(data[firstKey])
          ? data[firstKey][0]
          : String(data[firstKey]);
        setError(msg);
      } else {
        setError('Unable to create account. Please verify your details.');
      }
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
        <div className="w-full max-w-[448px] bg-white border border-[#e2e8f0] rounded-[16px] p-8 shadow-xs space-y-5">
          <ColdStartBanner />

          {/* Header */}
          <div className="space-y-1.5">
            <h2 className="text-[24px] font-bold leading-[32px] tracking-[-0.4px] text-[#0f172a]">
              Create Portal Account
            </h2>
            <p className="text-[14px] leading-[20px] text-[#475569]">
              Register your university credentials for IQAC audit access.
            </p>
          </div>

          {/* Role Toggle (Coordinator / Dean only; Staff accounts are created by Coordinator) */}
          <div className="space-y-2">
            <div className="bg-[#f1f5f9] border border-[#e2e8f0] rounded-[8px] p-[5px] grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setRole('COORDINATOR')}
                className={`rounded-[6px] py-2.5 px-2 text-[12px] font-medium transition cursor-pointer ${
                  role === 'COORDINATOR'
                    ? 'bg-white text-[#4b00fb] shadow-xs'
                    : 'text-[#475569] hover:text-[#0f172a]'
                }`}
              >
                Audit Coordinator
              </button>
              <button
                type="button"
                onClick={() => setRole('DEAN')}
                className={`rounded-[6px] py-2.5 px-2 text-[12px] font-medium transition cursor-pointer ${
                  role === 'DEAN'
                    ? 'bg-white text-[#4b00fb] shadow-xs'
                    : 'text-[#475569] hover:text-[#0f172a]'
                }`}
              >
                Dean
              </button>
            </div>
            <p className="text-[11px] text-[#64748b]">
              Staff / Faculty accounts cannot self-register. Only faculty added by the IQAC Coordinator in Faculty Management can access the Staff Dashboard.
            </p>
          </div>

          {error && (
            <div className="rounded-[8px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label
                htmlFor="signup-name"
                className="block text-[12px] font-medium text-[#0f172a]"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="w-[18px] h-[18px] text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="signup-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. Priya Sharma"
                  className="w-full rounded-[8px] border border-[#e2e8f0] bg-white pl-10 pr-3.5 py-2.5 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#4b00fb] focus:outline-none focus:ring-2 focus:ring-[#4b00fb]/15"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="signup-login-id"
                className="block text-[12px] font-medium text-[#0f172a]"
              >
                {role === 'COORDINATOR'
                  ? 'Coordinator ID'
                  : role === 'DEAN'
                    ? 'Dean Login ID'
                    : 'Login ID'}
              </label>
              <div className="relative">
                <IdCard className="w-[18px] h-[18px] text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="signup-login-id"
                  type="text"
                  required
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder={
                    role === 'COORDINATOR'
                      ? 'IQAC-ADM-001'
                      : role === 'DEAN'
                        ? 'Emp ID'
                        : 'FAC-PRIYA-042'
                  }
                  className="w-full rounded-[8px] border border-[#e2e8f0] bg-white pl-10 pr-3.5 py-2.5 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#4b00fb] focus:outline-none focus:ring-2 focus:ring-[#4b00fb]/15"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="signup-email"
                className="block text-[12px] font-medium text-[#0f172a]"
              >
                Institutional Email
              </label>
              <div className="relative">
                <Mail className="w-[18px] h-[18px] text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="signup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya.sharma@dsu.edu.in"
                  className="w-full rounded-[8px] border border-[#e2e8f0] bg-white pl-10 pr-3.5 py-2.5 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#4b00fb] focus:outline-none focus:ring-2 focus:ring-[#4b00fb]/15"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="signup-password"
                  className="block text-[12px] font-medium text-[#0f172a]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-[18px] h-[18px] text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 chars"
                    className="w-full rounded-[8px] border border-[#e2e8f0] bg-white pl-10 pr-9 py-2.5 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#4b00fb] focus:outline-none focus:ring-2 focus:ring-[#4b00fb]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="signup-confirm-password"
                  className="block text-[12px] font-medium text-[#0f172a]"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-[18px] h-[18px] text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="signup-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-[8px] border border-[#e2e8f0] bg-white pl-10 pr-3 py-2.5 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#4b00fb] focus:outline-none focus:ring-2 focus:ring-[#4b00fb]/15"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-3 text-[14px] font-medium text-white transition cursor-pointer"
            >
              <UserPlus className="w-[18px] h-[18px]" />
              <span>
                {submitting
                  ? 'Creating Account...'
                  : role === 'COORDINATOR'
                    ? 'Register as Audit Coordinator'
                    : role === 'DEAN'
                      ? 'Register as Dean'
                      : 'Register as Staff / Faculty'}
              </span>
            </button>
          </form>

          {/* Footer */}
          <div className="border-t border-[#e2e8f0] pt-4 flex items-center justify-between text-[12px]">
            <div className="inline-flex items-center gap-2 text-[#475569]">
              <ShieldCheck className="w-4 h-4 text-[#0d9488]" />
              <span>Already registered?</span>
            </div>
            <Link
              to="/login"
              className="font-medium text-[#4b00fb] hover:underline"
            >
              Sign in to Portal
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
