import { useEffect, useState } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { DEPARTMENTS, DESIGNATIONS } from '../utils/coordinatorConstants';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

export default function CoordinatorEditFaculty() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [employeeId, setEmployeeId] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('Commerce');
  const [designation, setDesignation] = useState('Associate Professor');
  const [email, setEmail] = useState('');
  const [loginId, setLoginId] = useState('');
  const [accountStatus, setAccountStatus] = useState('ACTIVE');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const hydrate = (member) => {
      if (!member) return;
      setEmployeeId(member.employee_id || `EMP-${id}`);
      setFullName(member.full_name || '');
      setDepartment(member.department || 'Commerce');
      setDesignation(member.designation || 'Associate Professor');
      setEmail(member.email || '');
      setLoginId(member.login_id || '');
      setAccountStatus(member.is_active !== false ? 'ACTIVE' : 'INACTIVE');
    };

    api
      .get(`/coordinator/faculty/${id}/`)
      .then((res) => hydrate(res.data))
      .catch(() => setError('Unable to load faculty details.'));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    setSaving(true);
    try {
      await api.patch(`/coordinator/faculty/${id}/`, {
        full_name: fullName,
        department,
        designation,
        email,
        login_id: loginId,
        is_active: accountStatus === 'ACTIVE',
      });
      navigate('/coordinator/faculty');
    } catch {
      setError('Unable to save changes. Please verify your inputs.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalLayout
      title="Edit Faculty Member"
      workspaceLabel="Coordinator Admin"
      navItems={buildCoordinatorNavItems()}
      activeKey="faculty"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="max-w-[820px] mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/coordinator/faculty')}
            className="inline-flex items-center gap-2 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3.5 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {employeeId && (
            <span className="rounded-[6px] border border-[#e2e8f0] bg-white px-2.5 py-1 font-mono-code text-[12px] text-[#475569]">
              {employeeId}
            </span>
          )}
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-6 space-y-6">
          {error && (
            <div className="rounded-[8px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Faculty Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 py-2.5 text-[13px] focus:border-[#4b00fb] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 py-2.5 text-[13px] bg-white focus:border-[#4b00fb] focus:outline-none"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Designation
                </label>
                <select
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
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3.5 py-2.5 text-[13px] focus:border-[#4b00fb] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Login ID
                </label>
                <input
                  type="text"
                  required
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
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
            </div>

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
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-2.5 text-[13px] font-medium text-white cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </PortalLayout>
  );
}
