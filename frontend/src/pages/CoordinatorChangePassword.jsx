import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

export default function CoordinatorChangePassword() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    if (user?.isDemo) {
      setSuccess('Account password updated (Demo preview mode).');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.post('/auth/change-password/', {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setSuccess(data.message || 'Account password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  };

  const navItems = buildCoordinatorNavItems(6);

  return (
    <PortalLayout
      title="Change Account Password"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="settings"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
      unreadNotifications={6}
    >
      <div className="w-full space-y-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('/coordinator/settings')}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3 py-1.5 text-[12px] font-medium text-[#0f172a] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Settings</span>
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#e2e8f0] rounded-[12px] p-6 max-w-[600px] space-y-4 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]"
        >
          <div>
            <h2 className="text-[14px] font-semibold text-[#0f172a]">
              Update Credentials
            </h2>
            <p className="text-[12px] text-[#475569] mt-0.5">
              Choose a strong password with at least 8 characters, one uppercase letter, and one number.
            </p>
          </div>

          {error && (
            <div className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2 text-[12px] text-[#dc2626]">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-2 text-[12px] text-[#14532d]">
              {success}
            </div>
          )}

          <div className="space-y-1">
            <label className="block text-[12px] font-medium text-[#0f172a]">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#0f172a] placeholder:text-[#6b7280] focus:border-[#4b00fb] focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[12px] font-medium text-[#0f172a]">
              New Password
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#0f172a] placeholder:text-[#6b7280] focus:border-[#4b00fb] focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[12px] font-medium text-[#0f172a]">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#0f172a] placeholder:text-[#6b7280] focus:border-[#4b00fb] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/coordinator/settings')}
              className="rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-4 py-2 text-[12px] font-medium text-[#0f172a] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-2 text-[12px] font-medium text-white cursor-pointer"
            >
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </PortalLayout>
  );
}
