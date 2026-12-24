import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { DEPARTMENTS, DESIGNATIONS } from '../utils/coordinatorConstants';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

export default function CoordinatorAddFaculty() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState('Assistant Professor');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loginId, setLoginId] = useState('');
  const [accountStatus, setAccountStatus] = useState('ACTIVE');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/coordinator/faculty/', {
        full_name: fullName,
        employee_id: employeeId,
        department,
        designation,
        email,
        phone,
        login_id: loginId,
        is_active: accountStatus === 'ACTIVE',
        password,
        confirm_password: confirmPassword,
      });
      navigate('/coordinator/faculty');
    } catch (err) {
      const data = err.response?.data;
      if (data && typeof data === 'object') {
        const firstKey = Object.keys(data)[0];
        const msg = Array.isArray(data[firstKey])
          ? data[firstKey][0]
          : String(data[firstKey]);
        setError(msg);
      } else {
        setError('Unable to create faculty account.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalLayout
      title="Add New Faculty Member"
      workspaceLabel="Coordinator Admin"
      navItems={buildCoordinatorNavItems()}
      activeKey="faculty"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="max-w-[820px] mx-auto space-y-5">
        <button
          type="button"
          onClick={() => navigate('/coordinator/faculty')}
          className="inline-flex items-center gap-2 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3.5 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-6 space-y-6">
          <div>
            <h2 className="text-[16px] font-bold text-[#0f172a]">
              Faculty &amp; Credential Details
            </h2>
            <p className="text-[12px] text-[#64748b] mt-0.5">
              Create an institutional account so the faculty member can log in
              and receive NAAC audit tasks.
            </p>
          </div>

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Faculty Name *
                </label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Dr. Kavita Deshmukh"
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 py-2.5 text-[13px] focus:border-[#4b00fb] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Employee ID *
                </label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="e.g., EMP-2026-046"
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 py-2.5 text-[13px] focus:border-[#4b00fb] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Department *
                </label>
                <select
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 py-2.5 text-[13px] bg-white focus:border-[#4b00fb] focus:outline-none"
                >
                  <option value="">Select Department</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Designation *
                </label>
                <select
                  required
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 py-2.5 text-[13px] bg-white focus:border-[#4b00fb] focus:outline-none"
                >
                  {DESIGNATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kavita.deshmukh@dsu.edu.in"
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 py-2.5 text-[13px] focus:border-[#4b00fb] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Mobile Number *
                </label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98200 11223"
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 py-2.5 text-[13px] focus:border-[#4b00fb] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Login ID *
                </label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="FAC-KAVITA-046"
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 py-2.5 text-[13px] focus:border-[#4b00fb] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Account Status
                </label>
                <select
                  value={accountStatus}
                  onChange={(e) => setAccountStatus(e.target.value)}
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 py-2.5 text-[13px] bg-white focus:border-[#4b00fb] focus:outline-none"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Password *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 pr-10 py-2.5 text-[13px] focus:border-[#4b00fb] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Confirm Password *
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 pr-10 py-2.5 text-[13px] focus:border-[#4b00fb] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <p className="text-[13px] font-medium text-red-600">{error}</p>
            )}

            <div className="border-t border-[#e2e8f0] pt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate('/coordinator/faculty')}
                className="rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-4 py-2.5 text-[13px] font-medium text-[#0f172a] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-2.5 text-[13px] font-medium text-white cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>
                  {submitting ? 'Creating...' : 'Create Faculty Account'}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </PortalLayout>
  );
}
