import { useEffect, useMemo, useState } from 'react';
import { Building2, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

const STATUS_BADGE = {
  Completed: 'bg-[#dcfce7] text-[#14532d]',
  'In Progress': 'bg-[#dbeafe] text-[#1e3a8a]',
  Pending: 'bg-[#ffedd5] text-[#7c2d12]',
  Overdue: 'bg-[#fee2e2] text-[#7f1d1d]',
};

export default function CoordinatorMasterDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('ALL');
  const [completionFilter, setCompletionFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState('HIGH_TO_LOW');
  const [exportNotice, setExportNotice] = useState('');

  useEffect(() => {
    api
      .get('/coordinator/master/')
      .then((res) => setData(res.data))
      .catch(() => setData(null));
  }, []);

  const kpis = data?.kpis || {
    readiness_pct: 0,
    total_assigned: 0,
    total_faculty: 0,
    completed: 0,
    in_progress: 0,
    pending: 0,
    overdue: 0,
  };

  const faculty = useMemo(() => data?.faculty_matrix || [], [data?.faculty_matrix]);

  const departments = useMemo(
    () => Array.from(new Set(faculty.map((f) => f.department).filter(Boolean))).sort(),
    [faculty]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = faculty.filter((f) => {
      const matchesQ =
        !q ||
        f.full_name?.toLowerCase().includes(q) ||
        f.employee_id?.toLowerCase().includes(q);
      const matchesDept = department === 'ALL' || f.department === department;
      let matchesCompletion = true;
      if (completionFilter === 'OVERDUE') {
        matchesCompletion = (f.overdue || 0) > 0 || f.status === 'Overdue';
      } else if (completionFilter === 'PENDING') {
        matchesCompletion = (f.pending || 0) > 0 || f.status === 'Pending';
      } else if (completionFilter === 'TO_BE_REVIEWED') {
        matchesCompletion =
          f.status === 'In Progress' || f.status === 'To be reviewed';
      } else if (completionFilter === 'COMPLETED') {
        matchesCompletion = f.status === 'Completed' || f.pct === 100;
      }
      return matchesQ && matchesDept && matchesCompletion;
    });
    return [...list].sort((a, b) =>
      sortOrder === 'HIGH_TO_LOW' ? b.pct - a.pct : a.pct - b.pct
    );
  }, [faculty, search, department, completionFilter, sortOrder]);

  const total = Math.max(kpis.total_assigned, 1);
  const completedW = (kpis.completed / total) * 100;
  const inProgressW = (kpis.in_progress / total) * 100;
  const pendingW = (kpis.pending / total) * 100;
  const overdueW = (kpis.overdue / total) * 100;

  const handleExport = () => {
    const csvRows = [
      ['Faculty ID', 'Faculty Name', 'Department', 'Assigned', 'Completed', 'Pending', 'Overdue', 'Completion %', 'Status'].join(','),
      ...filtered.map((f) =>
        [f.employee_id, `"${f.full_name}"`, `"${f.department}"`, f.assigned, f.completed, f.pending, f.overdue, `${f.pct}%`, f.status].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'master_naac_compliance_matrix.csv';
    link.click();
    URL.revokeObjectURL(url);
    setExportNotice('Master NAAC Compliance Matrix exported as CSV.');
    setTimeout(() => setExportNotice(''), 3500);
  };

  const navItems = buildCoordinatorNavItems(0);

  return (
    <PortalLayout
      title="Master Dashboard"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="master"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-[#64748b]">
            University-wide NAAC Cycle III readiness, faculty compliance, and department drilldowns
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/coordinator/master/departments')}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3.5 py-2 text-[12px] font-medium text-[#0f172a] cursor-pointer"
            >
              <Building2 className="w-4 h-4 text-[#475569]" />
              <span>Specialisation-wise Audit Progress</span>
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[12px] font-medium text-white cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Audit Report</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-2.5 text-[13px] text-[#14532d]">
            {exportNotice}
          </div>
        )}

        {/* 5 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">Overall Readiness</div>
            <div className="text-[20px] font-semibold text-[#4b00fb]">{kpis.readiness_pct}%</div>
            <div className="text-[12px] text-[#14532d]">Live institutional score</div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">Total Assigned</div>
            <div className="text-[20px] font-semibold text-[#0f172a]">{kpis.total_assigned}</div>
            <div className="text-[12px] text-[#475569]">Across {kpis.total_faculty} faculty</div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">Completed</div>
            <div className="text-[20px] font-semibold text-[#14532d]">{kpis.completed}</div>
            <div className="text-[12px] text-[#475569]">Verified &amp; archived</div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">Pending / In Progress</div>
            <div className="text-[20px] font-semibold text-[#7c2d12]">
              {kpis.pending + kpis.in_progress}
            </div>
            <div className="text-[12px] text-[#475569]">Awaiting submission</div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">Overdue Tasks</div>
            <div className="text-[20px] font-semibold text-[#dc2626]">{kpis.overdue}</div>
            <div className="text-[12px] text-[#dc2626]">Escalation required</div>
          </div>
        </div>

        {/* University-Wide Completion Progress Bar */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-3 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-semibold text-[#0f172a]">
                University-Wide NAAC Cycle III Completion
              </h2>
              <p className="text-[12px] text-[#475569]">
                {kpis.completed} of {kpis.total_assigned} institutional audit deliverables verified
              </p>
            </div>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#b0fff9] text-[#003735] text-[12px] font-medium">
              {kpis.readiness_pct}% Completed
            </span>
          </div>

          <div className="h-3.5 w-full rounded-full bg-[#f1f5f9] overflow-hidden flex">
            <div className="bg-[#16a34a] h-full" style={{ width: `${completedW}%` }} />
            <div className="bg-[#2563eb] h-full" style={{ width: `${inProgressW}%` }} />
            <div className="bg-[#ea580c] h-full" style={{ width: `${pendingW}%` }} />
            <div className="bg-[#dc2626] h-full" style={{ width: `${overdueW}%` }} />
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[12px] text-[#475569]">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#16a34a]" />
              Completed ({kpis.completed})
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" />
              In Progress ({kpis.in_progress})
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ea580c]" />
              Pending ({kpis.pending})
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#dc2626]" />
              Overdue ({kpis.overdue})
            </span>
          </div>
        </div>

        {/* Faculty Compliance & Progress Matrix */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] overflow-hidden">
          <div className="p-4 border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[14px] font-semibold text-[#0f172a]">
                Faculty Compliance &amp; Progress Matrix
              </h2>
              <p className="text-[12px] text-[#475569]">
                Monitor individual faculty submission rates and drill down into task-level status
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search faculty or ID..."
                className="w-56 rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-[12px] text-[#0f172a] placeholder:text-[#6b7280] focus:border-[#4b00fb] focus:outline-none"
              />
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-[12px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={completionFilter}
                onChange={(e) => setCompletionFilter(e.target.value)}
                className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-[12px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
              >
                <option value="ALL">Completion: All</option>
                <option value="OVERDUE">Overdue</option>
                <option value="PENDING">Pending</option>
                <option value="TO_BE_REVIEWED">To be reviewed</option>
                <option value="COMPLETED">Completed</option>
              </select>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-[12px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
              >
                <option value="HIGH_TO_LOW">Completion: High to Low</option>
                <option value="LOW_TO_HIGH">Completion: Low to High</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#475569]">
                  <th className="py-3.5 px-4">Faculty ID</th>
                  <th className="py-3.5 px-4">Faculty Name</th>
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-4">Assigned</th>
                  <th className="py-3.5 px-4">Completed</th>
                  <th className="py-3.5 px-4">Pending</th>
                  <th className="py-3.5 px-4">Overdue</th>
                  <th className="py-3.5 px-4">Completion %</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0] text-[13px]">
                {filtered.map((f) => {
                  const barColor =
                    f.pct === 100
                      ? 'bg-[#16a34a]'
                      : f.pct >= 80
                        ? 'bg-[#2563eb]'
                        : f.pct >= 60
                          ? 'bg-[#ea580c]'
                          : 'bg-[#dc2626]';
                  return (
                    <tr key={f.id} className="hover:bg-[#f8fafc]/70">
                      <td className="py-4 px-4 font-mono text-[12px] font-medium text-[#475569] whitespace-nowrap">
                        {f.employee_id}
                      </td>
                      <td className="py-4 px-4 font-medium text-[#0f172a] whitespace-nowrap">
                        {f.full_name}
                      </td>
                      <td className="py-4 px-4 text-[12px] text-[#475569] whitespace-nowrap">
                        {f.department}
                      </td>
                      <td className="py-4 px-4 text-[12px] text-[#0f172a]">{f.assigned}</td>
                      <td className="py-4 px-4 text-[12px] font-medium text-[#14532d]">
                        {f.completed}
                      </td>
                      <td className="py-4 px-4 text-[12px] text-[#7c2d12]">{f.pending}</td>
                      <td className="py-4 px-4 text-[12px] font-medium text-[#dc2626]">
                        {f.overdue}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 rounded-full bg-[#f1f5f9] overflow-hidden">
                            <div className={`h-full ${barColor}`} style={{ width: `${f.pct}%` }} />
                          </div>
                          <span
                            className={`text-[12px] font-semibold ${
                              f.pct < 50 ? 'text-[#dc2626]' : 'text-[#0f172a]'
                            }`}
                          >
                            {f.pct}%
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${
                            STATUS_BADGE[f.status] || 'bg-[#f1f5f9] text-[#475569]'
                          }`}
                        >
                          {f.status}
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(`/coordinator/master/faculty/${f.id}`)}
                          className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
                        >
                          View Progress
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-[13px] text-[#64748b]">
                      No faculty compliance records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
