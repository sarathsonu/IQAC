import { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  KeyRound,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { DESIGNATIONS } from '../utils/coordinatorConstants';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

export default function CoordinatorFacultyManagement() {
  const navigate = useNavigate();

  const [faculty, setFaculty] = useState([]);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('ALL');
  const [designation, setDesignation] = useState('ALL');
  const [sortBy, setSortBy] = useState('NAME_ASC');

  const [viewMember, setViewMember] = useState(null);
  const [resetMember, setResetMember] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const [deleteMember, setDeleteMember] = useState(null);

  useEffect(() => {
    api
      .get('/coordinator/faculty/')
      .then((res) => setFaculty(res.data))
      .catch(() => setFaculty([]));
  }, []);

  const departments = useMemo(
    () =>
      Array.from(
        new Set(faculty.map((f) => f.department).filter(Boolean))
      ).sort(),
    [faculty]
  );

  const designations = useMemo(
    () =>
      Array.from(
        new Set([
          ...DESIGNATIONS,
          ...faculty.map((f) => f.designation).filter(Boolean),
        ])
      ),
    [faculty]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = faculty.filter((f) => {
      const matchesSearch =
        !q ||
        f.full_name?.toLowerCase().includes(q) ||
        f.employee_id?.toLowerCase().includes(q) ||
        f.email?.toLowerCase().includes(q) ||
        f.login_id?.toLowerCase().includes(q);
      const matchesDept = department === 'ALL' || f.department === department;
      const matchesDesig =
        designation === 'ALL' || f.designation === designation;
      return matchesSearch && matchesDept && matchesDesig;
    });

    if (sortBy === 'COMPLETION_DESC') {
      return [...list].sort(
        (a, b) => (b.completion_pct || 0) - (a.completion_pct || 0)
      );
    }
    if (sortBy === 'ID_ASC') {
      return [...list].sort((a, b) =>
        (a.employee_id || '').localeCompare(b.employee_id || '')
      );
    }
    return [...list].sort((a, b) =>
      (a.full_name || '').localeCompare(b.full_name || '')
    );
  }, [faculty, search, department, designation, sortBy]);

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setResetMsg('Password must be at least 8 characters.');
      return;
    }
    try {
      await api.post(`/coordinator/faculty/${resetMember.id}/reset-password/`, {
        new_password: newPassword,
      });
      setResetMsg(`Password reset for ${resetMember.full_name}.`);
      setNewPassword('');
    } catch {
      setResetMsg('Unable to reset password.');
    }
  };

  const handleDelete = async () => {
    if (!deleteMember) return;
    const updated = faculty.filter((f) => f.id !== deleteMember.id);
    try {
      await api.delete(`/coordinator/faculty/${deleteMember.id}/`);
      setFaculty(updated);
    } catch {
      // keep state unchanged if delete fails
    } finally {
      setDeleteMember(null);
    }
  };

  return (
    <PortalLayout
      title={`Faculty Management (${filtered.length} Members)`}
      workspaceLabel="Coordinator Admin"
      navItems={buildCoordinatorNavItems()}
      activeKey="faculty"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="w-full space-y-5">
        {/* Top Action Row */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => navigate('/coordinator/faculty/new')}
            className="inline-flex items-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2.5 text-[13px] font-medium text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Faculty Member</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, ID, email, or login ID..."
              className="w-full rounded-[8px] border border-[#e2e8f0] bg-white pl-9 pr-3 py-2 text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#4b00fb] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
            >
              <option value="ALL">All Designations</option>
              {designations.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
            >
              <option value="NAME_ASC">Sort: Name (A–Z)</option>
              <option value="COMPLETION_DESC">Sort: Completion</option>
              <option value="ID_ASC">Sort: Faculty ID</option>
            </select>
          </div>
        </div>

        {/* Faculty Table */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#64748b]">
                <tr>
                  <th className="py-3.5 px-4">Faculty ID</th>
                  <th className="py-3.5 px-4">Faculty Name</th>
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-4">Designation</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Login ID</th>
                  <th className="py-3.5 px-4">Tasks</th>
                  <th className="py-3.5 px-4">Completion</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {filtered.map((member) => {
                  const pct = member.completion_pct || 0;
                  return (
                    <tr key={member.id} className="hover:bg-[#f8fafc]/70">
                      <td className="py-3.5 px-4 font-mono-code text-[12px] text-[#64748b] whitespace-nowrap">
                        {member.employee_id || `EMP-${String(member.id).padStart(3, '0')}`}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#0f172a]">
                        {member.full_name}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569]">
                        {member.department || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569]">
                        {member.designation || 'Faculty'}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569]">
                        {member.email}
                      </td>
                      <td className="py-3.5 px-4 font-mono-code text-[12px] text-[#334155] whitespace-nowrap">
                        {member.login_id}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                        {member.completed_tasks ?? 0} / {member.total_tasks ?? 0}
                      </td>
                      <td
                        className={`py-3.5 px-4 font-semibold whitespace-nowrap ${
                          pct >= 90
                            ? 'text-[#16a34a]'
                            : pct >= 60
                              ? 'text-[#2563eb]'
                              : 'text-[#dc2626]'
                        }`}
                      >
                        {pct}%
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            member.is_active !== false
                              ? 'bg-[#dcfce7] text-[#15803d]'
                              : 'bg-[#f1f5f9] text-[#475569]'
                          }`}
                        >
                          {member.is_active !== false ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewMember(member)}
                            className="p-1.5 text-[#4b00fb] hover:bg-[#ede9fe] rounded-md cursor-pointer"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/coordinator/faculty/${member.id}/edit`)
                            }
                            className="p-1.5 text-[#475569] hover:bg-[#f1f5f9] rounded-md cursor-pointer"
                            title="Edit Faculty"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetMember(member);
                              setNewPassword('');
                              setResetMsg('');
                            }}
                            className="p-1.5 text-[#475569] hover:bg-[#f1f5f9] rounded-md cursor-pointer"
                            title="Reset Password"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteMember(member)}
                            className="p-1.5 text-[#dc2626] hover:bg-[#fee2e2] rounded-md cursor-pointer"
                            title="Delete Faculty"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!filtered.length && (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-[#64748b]">
                      No faculty members match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* View Faculty Modal */}
      {viewMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[460px] bg-white border border-[#e2e8f0] rounded-[16px] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold text-[#0f172a]">
                {viewMember.full_name}
              </h3>
              <button
                type="button"
                onClick={() => setViewMember(null)}
                className="p-1 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-[13px]">
              <div>
                <div className="text-[11px] text-[#64748b]">Employee ID</div>
                <div className="font-mono-code font-medium">{viewMember.employee_id || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748b]">Login ID</div>
                <div className="font-mono-code font-medium">{viewMember.login_id}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748b]">Department</div>
                <div className="font-medium">{viewMember.department}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748b]">Designation</div>
                <div className="font-medium">{viewMember.designation}</div>
              </div>
              <div className="col-span-2">
                <div className="text-[11px] text-[#64748b]">Email</div>
                <div className="font-medium">{viewMember.email}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[400px] bg-white border border-[#e2e8f0] rounded-[16px] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold text-[#0f172a]">
                Reset Password
              </h3>
              <button
                type="button"
                onClick={() => setResetMember(null)}
                className="p-1 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[12px] text-[#64748b]">
              Set a new password for <strong>{resetMember.full_name}</strong>.
            </p>
            {resetMsg && (
              <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800">
                {resetMsg}
              </div>
            )}
            <form onSubmit={handleResetPassword} className="space-y-3">
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetMember(null)}
                  className="rounded-[8px] border border-[#e2e8f0] px-3.5 py-2 text-[12px] font-medium text-[#475569] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-3.5 py-2 text-[12px] font-medium text-white cursor-pointer"
                >
                  Reset Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[400px] bg-white border border-[#e2e8f0] rounded-[16px] p-6 space-y-4 shadow-xl">
            <h3 className="text-[17px] font-bold text-[#0f172a]">
              Remove Faculty Member?
            </h3>
            <p className="text-[13px] text-[#64748b]">
              Are you sure you want to remove{' '}
              <strong>{deleteMember.full_name}</strong> ({deleteMember.login_id}
              )? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteMember(null)}
                className="rounded-[8px] border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#475569] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-[8px] bg-[#dc2626] hover:bg-[#b91c1c] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
