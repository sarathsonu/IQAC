import { useEffect, useState } from 'react';
import { KeyRound, Pencil } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import EditProfileModal from '../components/EditProfileModal';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

export default function CoordinatorSettings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showEditModal, setShowEditModal] = useState(false);
  const [settings, setSettings] = useState({
    university_name: '',
    active_naac_cycle: '',
    coordinator_name: '',
    coordinator_login_id: '',
    auto_deadline_reminders: true,
    escalate_overdue_to_hod: true,
  });
  const [savedMsg, setSavedMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/coordinator/settings/')
      .then((res) => setSettings(res.data))
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/coordinator/settings/', settings);
      setSettings(res.data);
      setSavedMsg('Coordinator settings saved successfully.');
      setTimeout(() => setSavedMsg(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const navItems = buildCoordinatorNavItems(0);

  return (
    <PortalLayout
      title="My Profile"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="settings"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-[#64748b]">
            Manage your coordinator profile, institutional NAAC cycle details, and automated escalation rules
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3.5 py-2 text-[12px] font-medium text-[#0f172a] cursor-pointer"
            >
              <Pencil className="w-4 h-4 text-[#475569]" />
              <span>Edit Profile</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/coordinator/settings/password')}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3.5 py-2 text-[12px] font-medium text-[#0f172a] cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-[#475569]" />
              <span>Change Password</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px] shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
          <div>
            <div className="text-[12px] text-[#64748b]">Full Name</div>
            <div className="font-semibold text-[#0f172a] mt-0.5">
              {user?.full_name || settings.coordinator_name || '—'}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[#64748b]">Email Address</div>
            <div className="text-[#0f172a] mt-0.5">{user?.email || '—'}</div>
          </div>
          <div>
            <div className="text-[12px] text-[#64748b]">Contact Number</div>
            <div className="text-[#0f172a] mt-0.5">{user?.phone || '—'}</div>
          </div>
          <div>
            <div className="text-[12px] text-[#64748b]">Employee ID</div>
            <div className="font-mono-code font-medium text-[#0f172a] mt-0.5">
              {user?.employee_id || user?.login_id || '—'}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[#64748b]">Department / School</div>
            <div className="text-[#0f172a] mt-0.5">{user?.department || 'IQAC'}</div>
          </div>
          <div>
            <div className="text-[12px] text-[#64748b]">Designation</div>
            <div className="text-[#0f172a] mt-0.5">
              {user?.designation || 'Audit Coordinator'}
            </div>
          </div>
        </div>

        {savedMsg && (
          <div className="rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-2.5 text-[13px] text-[#14532d]">
            {savedMsg}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-4 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <h2 className="text-[14px] font-semibold text-[#0f172a] border-b border-[#e2e8f0] pb-2.5">
              University &amp; Audit Cycle Configuration
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[12px] font-medium text-[#0f172a]">
                  University Name
                </label>
                <input
                  type="text"
                  value={settings.university_name}
                  onChange={(e) =>
                    setSettings({ ...settings, university_name: e.target.value })
                  }
                  className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[12px] font-medium text-[#0f172a]">
                  Active NAAC Cycle
                </label>
                <input
                  type="text"
                  value={settings.active_naac_cycle}
                  onChange={(e) =>
                    setSettings({ ...settings, active_naac_cycle: e.target.value })
                  }
                  className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[12px] font-medium text-[#0f172a]">
                  Coordinator Name
                </label>
                <input
                  type="text"
                  value={settings.coordinator_name}
                  onChange={(e) =>
                    setSettings({ ...settings, coordinator_name: e.target.value })
                  }
                  className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[12px] font-medium text-[#0f172a]">
                  Coordinator Login ID
                </label>
                <input
                  type="text"
                  readOnly
                  value={settings.coordinator_login_id}
                  className="w-full rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 font-mono text-[13px] text-[#0f172a]"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-4 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <h2 className="text-[14px] font-semibold text-[#0f172a] border-b border-[#e2e8f0] pb-2.5">
              Automated Reminder &amp; Submission Rules
            </h2>

            <div className="space-y-3">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-[14px] font-medium text-[#0f172a]">
                    Send automatic deadline reminders
                  </div>
                  <div className="text-[12px] text-[#475569]">
                    Notify faculty 7 days and 2 days before task due dates
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.auto_deadline_reminders}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      auto_deadline_reminders: e.target.checked,
                    })
                  }
                  className="h-5 w-5 rounded border-[#cbd5e1] text-[#4b00fb] focus:ring-[#4b00fb]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-[14px] font-medium text-[#0f172a]">
                    Escalate overdue tasks to Department HoD
                  </div>
                  <div className="text-[12px] text-[#475569]">
                    Automatically copy Department Head when a task is overdue by 48 hours
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.escalate_overdue_to_hod}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      escalate_overdue_to_hod: e.target.checked,
                    })
                  }
                  className="h-5 w-5 rounded border-[#cbd5e1] text-[#4b00fb] focus:ring-[#4b00fb]"
                />
              </label>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        </form>
      </div>
      {showEditModal && (
        <EditProfileModal
          onClose={() => setShowEditModal(false)}
          onSaved={(msg) => {
            setSavedMsg(msg);
            setTimeout(() => setSavedMsg(''), 3000);
          }}
        />
      )}
    </PortalLayout>
  );
}
