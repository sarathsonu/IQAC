import { useState } from 'react';
import { Eye, EyeOff, Pencil, RefreshCw, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import EditProfileModal from '../components/EditProfileModal';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import { buildDeanNavItems, DEAN_ROUTE_MAP } from '../utils/deanNav';

export default function DeanProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const initials = (user?.full_name || user?.login_id || 'DN')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.post('/auth/change-password/', {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setMessage(data.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalLayout
      title="My Profile"
      workspaceLabel="Dean Oversight"
      navItems={buildDeanNavItems()}
      activeKey="profile"
      onSelectNav={(key) => navigate(DEAN_ROUTE_MAP[key])}
      brandBgClass="bg-[#16a6a0]"
      avatarClass="bg-[#16a6a0] text-white"
    >
      <div className="max-w-[900px] mx-auto space-y-5">
        {profileNotice && (
          <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] text-emerald-800">
            {profileNotice}
          </div>
        )}
        {/* Profile Header Card */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-[#16a6a0] text-white flex items-center justify-center text-[22px] font-bold shrink-0">
              {initials}
            </div>
            <div>
              <h2 className="text-[20px] font-bold text-[#0f172a]">
                {user?.full_name || 'Dean'}
              </h2>
              <p className="text-[13px] text-[#64748b] mt-0.5">
                {user?.designation || 'Dean'} ·{' '}
                {user?.department || 'School of Design & Digital Trans-Media'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="inline-flex items-center gap-2 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-4 py-2.5 text-[13px] font-medium text-[#0f172a] cursor-pointer"
            >
              <Pencil className="w-4 h-4 text-[#475569]" />
              <span>Edit Profile</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowModal(true);
                setError('');
                setMessage('');
              }}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2.5 text-[13px] font-medium text-white cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Change Password</span>
            </button>
          </div>
        </div>

        {/* Profile Details Card */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-[14px]">
          <div>
            <div className="text-[12px] text-[#64748b]">Full Name</div>
            <div className="font-semibold text-[#0f172a] mt-1">
              {user?.full_name || '—'}
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[#64748b]">Employee ID</div>
            <div className="font-mono-code font-medium text-[#0f172a] mt-1">
              {user?.employee_id || user?.login_id || '—'}
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[#64748b]">School / Department</div>
            <div className="font-semibold text-[#0f172a] mt-1">
              {user?.department || 'School of Design & Digital Trans-Media'}
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[#64748b]">Role</div>
            <div className="font-semibold text-[#0f172a] mt-1">
              {user?.designation || 'Dean'}
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[#64748b]">Email Address</div>
            <div className="text-[#0f172a] mt-1">
              {user?.email || '—'}
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[#64748b]">Contact Number</div>
            <div className="text-[#0f172a] mt-1">
              {user?.phone || '—'}
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[#64748b]">Login ID</div>
            <div className="font-mono-code font-medium text-[#0f172a] mt-1">
              {user?.login_id || '—'}
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[#64748b]">Account Status</div>
            <div className="mt-1">
              <span className="inline-block rounded-full bg-[#dcfce7] text-[#15803d] px-2.5 py-0.5 text-[11px] font-semibold">
                Active
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <EditProfileModal
          onClose={() => setShowEditModal(false)}
          onSaved={(msg) => {
            setProfileNotice(msg);
            setTimeout(() => setProfileNotice(''), 3000);
          }}
        />
      )}

      {/* Change Password Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[420px] bg-white border border-[#e2e8f0] rounded-[16px] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold text-[#0f172a]">
                Change Password
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full rounded-[8px] border border-[#e2e8f0] px-3 pr-9 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((p) => !p)}
                    aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-[8px] border border-[#e2e8f0] px-3 pr-9 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((p) => !p)}
                    aria-label={showNew ? 'Hide new password' : 'Show new password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-[8px] border border-[#e2e8f0] px-3 pr-9 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((p) => !p)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-[12px] font-medium text-red-600">{error}</p>
              )}
              {message && (
                <p className="text-[12px] font-medium text-emerald-700">{message}</p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-[8px] border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#475569] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
                >
                  {saving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
