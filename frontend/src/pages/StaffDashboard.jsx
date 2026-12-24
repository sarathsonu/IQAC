import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Eye,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import { buildStaffNavItems, STAFF_ROUTE_MAP } from '../utils/staffNav';

const STATUS_BADGE = {
  PENDING: 'bg-[#ffedd5] text-[#c2410c]',
  OVERDUE: 'bg-[#fee2e2] text-[#dc2626]',
  IN_PROGRESS: 'bg-[#dbeafe] text-[#1d4ed8]',
  COMPLETED: 'bg-[#dcfce7] text-[#15803d]',
};

const STATUS_LABEL = {
  PENDING: 'Pending',
  OVERDUE: 'Overdue',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

export default function StaffDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [academicYear, setAcademicYear] = useState('2026–27');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    api
      .get('/dashboard/staff/')
      .then((res) => {
        if (mounted) setData(res.data);
      })
      .catch(() => {
        if (mounted) setData(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const kpis = data?.kpis || {
    total: 0,
    completed: 0,
    pending: 0,
    overdue: 0,
    completion_pct: 0,
  };

  const navItems = buildStaffNavItems(
    {
      total: kpis.total,
      completed: kpis.completed,
      pending: kpis.pending,
      rejected: kpis.rejected || 0,
      unread: data?.unread_notifications || 0,
    },
    'dashboard'
  );

  // Donut chart math (radius 52, circumference ~326.7)
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const completedArc = (kpis.completion_pct / 100) * circumference;

  return (
    <PortalLayout
      title="Staff Dashboard – Overview"
      workspaceLabel="Faculty Workspace"
      navItems={navItems}
      activeKey="dashboard"
      onSelectNav={(key) => navigate(STAFF_ROUTE_MAP[key])}
      unreadNotifications={data?.unread_notifications || 0}
    >
      <div className="max-w-[1200px] mx-auto space-y-5">
        {/* Welcome Banner */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-[22px] font-bold text-[#0f172a]">
              Good Morning, {user?.full_name || user?.login_id}
            </h2>
            <p className="text-[13px] text-[#64748b] mt-1">
              Welcome to your IQAC Audit Dashboard · NAAC Cycle III (AY {academicYear})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            <select
              aria-label="Academic Year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 py-2.5 text-[13px] font-medium text-[#0f172a] focus:border-[#4b00fb] focus:outline-none cursor-pointer"
            >
              <option value="2026–27">AY 2026–27</option>
              <option value="2025–26">AY 2025–26</option>
              <option value="2024–25">AY 2024–25</option>
              <option value="2023–24">AY 2023–24</option>
            </select>
            <button
              type="button"
              onClick={() => navigate('/staff/tasks')}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2.5 text-[13px] font-medium text-white transition cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>View All Tasks</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex items-start justify-between">
            <div>
              <div className="text-[13px] font-medium text-[#475569]">
                Total Assigned Tasks
              </div>
              <div className="text-[32px] font-bold text-[#0f172a] mt-2 leading-none">
                {loading ? '—' : kpis.total}
              </div>
              <div className="text-[12px] text-[#64748b] mt-2">
                Across 7 NAAC Criteria
              </div>
            </div>
            <div className="h-9 w-9 rounded-[8px] bg-[#ede9fe] flex items-center justify-center">
              <ClipboardList className="w-4 h-4 text-[#4b00fb]" />
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex items-start justify-between">
            <div>
              <div className="text-[13px] font-medium text-[#475569]">
                Completed Tasks
              </div>
              <div className="text-[32px] font-bold text-[#0f172a] mt-2 leading-none">
                {loading ? '—' : kpis.completed}
              </div>
              <div className="text-[12px] text-[#16a34a] mt-2">
                Verified &amp; submitted
              </div>
            </div>
            <div className="h-9 w-9 rounded-[8px] bg-[#dcfce7] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4 text-[#16a34a]" />
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex items-start justify-between">
            <div>
              <div className="text-[13px] font-medium text-[#475569]">
                Pending Tasks
              </div>
              <div className="text-[32px] font-bold text-[#0f172a] mt-2 leading-none">
                {loading ? '—' : kpis.pending}
              </div>
              <div className="text-[12px] text-[#c2410c] mt-2">
                Awaiting document upload
              </div>
            </div>
            <div className="h-9 w-9 rounded-[8px] bg-[#ffedd5] flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4 text-[#ea580c]" />
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex items-start justify-between">
            <div>
              <div className="text-[13px] font-medium text-[#475569]">
                Overdue Tasks
              </div>
              <div className="text-[32px] font-bold text-[#dc2626] mt-2 leading-none">
                {loading ? '—' : kpis.overdue}
              </div>
              <div className="text-[12px] text-[#dc2626] mt-2">
                Immediate action required
              </div>
            </div>
            <div className="h-9 w-9 rounded-[8px] bg-[#fee2e2] flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-[#dc2626]" />
            </div>
          </div>
        </div>

        {/* Overall Audit Completion Progress */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <div>
              <h3 className="text-[15px] font-semibold text-[#0f172a]">
                Overall Audit Completion Progress
              </h3>
              <p className="text-[12px] text-[#64748b]">
                {kpis.completed} / {kpis.total} Tasks Completed
              </p>
            </div>
            <span className="text-[15px] font-bold text-[#4b00fb]">
              {kpis.completion_pct}% Overall Completion
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#f1f5f9] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#4b00fb] transition-all duration-500"
              style={{ width: `${kpis.completion_pct}%` }}
            />
          </div>
        </div>

        {/* Middle Grid: Breakdown Chart + Recently Assigned Tasks */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Donut Chart */}
          <div className="lg:col-span-4 bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-[15px] font-semibold text-[#0f172a]">
                Task Completion Breakdown
              </h3>
              <p className="text-[12px] text-[#64748b]">
                Completed vs Pending tasks
              </p>
            </div>

            <div className="my-6 flex items-center justify-center">
              <div className="relative h-[144px] w-[144px] flex items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128">
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="#fDE6C4"
                    strokeWidth="14"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="#16a34a"
                    strokeWidth="14"
                    strokeDasharray={`${completedArc} ${circumference}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute text-center">
                  <div className="text-[22px] font-bold text-[#0f172a] leading-tight">
                    {kpis.completion_pct}%
                  </div>
                  <div className="text-[11px] text-[#64748b]">
                    {kpis.completed} / {kpis.total} Done
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-[#e2e8f0] pt-3 flex items-center justify-around text-[12px] text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#16a34a]" />
                Completed ({kpis.completed})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ea580c]" />
                Pending ({kpis.pending})
              </span>
            </div>
          </div>

          {/* Recently Assigned Tasks Table */}
          <div className="lg:col-span-8 bg-white border border-[#e2e8f0] rounded-[12px] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[15px] font-semibold text-[#0f172a]">
                  Recently Assigned Tasks
                </h3>
                <p className="text-[12px] text-[#64748b]">
                  Latest NAAC audit deliverables allocated by IQAC Coordinator
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/staff/tasks')}
                className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
              >
                View All
              </button>
            </div>

            {data?.recent_tasks?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#e2e8f0] text-[12px] font-medium text-[#64748b]">
                      <th className="pb-2.5 pr-4">Task ID</th>
                      <th className="pb-2.5 pr-4">Task Name</th>
                      <th className="pb-2.5 pr-4">Due Date</th>
                      <th className="pb-2.5 pr-4">Status</th>
                      <th className="pb-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1f5f9]">
                    {data.recent_tasks.map((task) => (
                      <tr key={task.id}>
                        <td className="py-3 pr-4 font-mono-code text-[12px] text-[#64748b] whitespace-nowrap">
                          {task.task_code}
                        </td>
                        <td className="py-3 pr-4 font-medium text-[#0f172a]">
                          {task.title}
                        </td>
                        <td
                          className={`py-3 pr-4 whitespace-nowrap ${
                            task.status === 'OVERDUE'
                              ? 'text-[#dc2626] font-medium'
                              : 'text-[#475569]'
                          }`}
                        >
                          {task.due_date}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              STATUS_BADGE[task.status] || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {STATUS_LABEL[task.status] || task.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => navigate(`/staff/tasks/${task.task_code}`)}
                            className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
                          >
                            {task.status === 'COMPLETED' ? 'View' : 'Upload'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-10 text-center text-[13px] text-[#64748b]">
                No tasks assigned to you yet. Tasks allocated by your IQAC
                Coordinator will appear here.
              </div>
            )}
          </div>
        </div>

        {/* Bottom 3 Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Upcoming Deadlines */}
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-[#0f172a]">
                Upcoming Deadlines
              </h3>
              <Clock className="w-4 h-4 text-[#ea580c]" />
            </div>
            {data?.upcoming_deadlines?.length ? (
              <div className="space-y-2.5">
                {data.upcoming_deadlines.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3"
                  >
                    <div className="text-[13px] font-medium text-[#0f172a]">
                      {t.title}
                    </div>
                    <div className="text-[12px] text-[#9a3412] mt-0.5">
                      Due {t.due_date} · {t.criterion}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[#64748b] py-3">
                No upcoming deadlines.
              </p>
            )}
          </div>

          {/* Overdue Tasks */}
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-[#0f172a]">
                Overdue Tasks ({kpis.overdue})
              </h3>
              <AlertCircle className="w-4 h-4 text-[#dc2626]" />
            </div>
            {data?.overdue_tasks?.length ? (
              <div className="space-y-2.5">
                {data.overdue_tasks.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] p-3"
                  >
                    <div className="text-[13px] font-medium text-[#0f172a]">
                      {t.title}
                    </div>
                    <div className="text-[12px] text-[#dc2626] mt-0.5">
                      Due {t.due_date} · {t.criterion}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[#64748b] py-3">
                No overdue tasks—great job!
              </p>
            )}
          </div>

          {/* Recent Notifications */}
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-[#0f172a]">
                Recent Notifications
              </h3>
              <button
                type="button"
                onClick={() => navigate('/staff/notifications')}
                className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
              >
                All
              </button>
            </div>
            {data?.recent_notifications?.length ? (
              <div className="space-y-2.5">
                {data.recent_notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3"
                  >
                    <div className="text-[13px] font-medium text-[#0f172a]">
                      {n.title}
                    </div>
                    <div className="text-[12px] text-[#64748b] mt-0.5">
                      {n.sender_label}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[#64748b] py-3">
                No notifications yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
