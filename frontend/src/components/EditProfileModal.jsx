import { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function EditProfileModal({ onClose, onSaved }) {
  const { user, updateProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [employeeId, setEmployeeId] = useState(user?.employee_id || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [designation, setDesignation] = useState(user?.designation || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await updateProfile({
        full_name: fullName,
        employee_id: employeeId,
        department,
        designation,
        email,
        phone,
      });
      onSaved?.('Profile updated successfully.');
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-[480px] bg-white border border-[#e2e8f0] rounded-[16px] p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-[18px] font-bold text-[#0f172a]">Edit Profile</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                Employee ID
              </label>
              <input
                type="text"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                Department / School
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                Designation
              </label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                Contact Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="text-[12px] font-medium text-red-600">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[8px] border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#475569] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
