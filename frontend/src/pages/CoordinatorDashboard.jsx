import { useEffect, useState } from 'react';
import {
  CheckSquare,
  FileBarChart2,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

export default function CoordinatorDashboard() {
  const navigate = useNavigate();
  const [academicYear, setAcademicYear] = useState('2026–27');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    api
      .get('/dashboard/coordinator/')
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
    total_faculty: 0,
    total_tasks: 0,
    completed_tasks: 0,
    pending_tasks: 0,
    in_progress_tasks: 0,
    overdue_tasks: 0,
    completion_pct: 0,
  };

  const navItems = buildCoordinatorNavItems(data?.unread_notifications || 0);

  // Multi-segment donut math
  const total = Math.max(kpis.total_tasks, 1);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const completedLen = (kpis.completed_tasks / total) * circumference;
  const inProgressLen = (kpis.in_progress_tasks / total) * circumference;
  const pendingLen = (kpis.pending_tasks / total) * circumference;
  const overdueLen = (kpis.overdue_tasks / total) * circumference;

  return (
    <PortalLayout
      title="Welcome to IQAC Audit Management"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="dashboard"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
      unreadNotifications={data?.unread_notifications || 0}
    >
      <div className="w-full space-y-5">
        {/* Subtitle + Quick Actions */}
        <div className="space-y-3">
          <p className="text-[13px] text-[#64748b]">
            Dayananda Sagar University · NAAC Cycle III Audit Overview (AY {academicYear})
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/coordinator/faculty/new')}
              className="inline-flex items-center gap-2 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-4 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-[#475569]" />
              <span>Add Faculty Member</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/coordinator/assign')}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
            >
              <CheckSquare className="w-4 h-4" />
              <span>Assign New Task</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/coordinator/master')}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#142b4a] hover:bg-[#1c3a63] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
            >
              <TrendingUp className="w-4 h-4" />
              <span>View Master Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/coordinator/reports')}
              className="inline-flex items-center gap-2 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-4 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
            >
              <FileBarChart2 className="w-4 h-4 text-[#475569]" />
              <span>Generate Report</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/coordinator/approvals')}
              className="inline-flex items-center gap-2 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-4 py-2 text-[13px] font-medium text-[#4b00fb] cursor-pointer"
            >
              <span>Approval Queue</span>
            </button>
            <select
              aria-label="Academic Year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 py-2 text-[13px] font-medium text-[#0f172a] focus:border-[#4b00fb] focus:outline-none cursor-pointer"
            >
              <option value="2026–27">AY 2026–27</option>
              <option value="2025–26">AY 2025–26</option>
              <option value="2024–25">AY 2024–25</option>
              <option value="2023–24">AY 2023–24</option>
            </select>
          </div>
        </div>

        {/* 5 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4">
            <div className="text-[12px] font-medium text-[#475569]">
              Total Faculty Members
            </div>
            <div className="text-[30px] font-bold text-[#0f172a] mt-2 leading-none">
              {loading ? '—' : kpis.total_faculty}
            </div>
            <div className="text-[12px] text-[#2864b4] mt-2">
              Registered staff accounts
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4">
            <div className="text-[12px] font-medium text-[#475569]">
              Total Tasks Assigned
            </div>
            <div className="text-[30px] font-bold text-[#0f172a] mt-2 leading-none">
              {loading ? '—' : kpis.total_tasks}
            </div>
            <div className="text-[12px] text-[#64748b] mt-2">
              7 NAAC Criteria
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4">
            <div className="text-[12px] font-medium text-[#475569]">
              Tasks Completed
            </div>
            <div className="text-[30px] font-bold text-[#16a34a] mt-2 leading-none">
              {loading ? '—' : kpis.completed_tasks}
            </div>
            <div className="text-[12px] text-[#16a34a] mt-2">
              Evidence verified
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4">
            <div className="text-[12px] font-medium text-[#475569]">
              Tasks Pending
            </div>
            <div className="text-[30px] font-bold text-[#c2410c] mt-2 leading-none">
              {loading ? '—' : kpis.pending_tasks}
            </div>
            <div className="text-[12px] text-[#c2410c] mt-2">
              Includes {kpis.overdue_tasks} overdue
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4">
            <div className="text-[12px] font-medium text-[#475569]">
              Overall Completion
            </div>
            <div className="text-[30px] font-bold text-[#4b00fb] mt-2 leading-none">
              {loading ? '—' : `${kpis.completion_pct}%`}
            </div>
            <div className="text-[12px] text-[#64748b] mt-2">
              {kpis.completed_tasks} / {kpis.total_tasks} Tasks
            </div>
          </div>
        </div>

        {/* University-Wide Progress */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-[#0f172a]">
              University-Wide Audit Completion Progress
            </h3>
            <span className="text-[14px] font-bold text-[#4b00fb]">
              {kpis.completion_pct}% ({kpis.completed_tasks} / {kpis.total_tasks})
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#f1f5f9] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#4b00fb] transition-all duration-500"
              style={{ width: `${kpis.completion_pct}%` }}
            />
          </div>
        </div>

        {/* Middle Row: Status Distribution + Department Progress */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Task Status Distribution */}
          <div className="lg:col-span-5 bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-[15px] font-semibold text-[#0f172a]">
                Task Status Distribution
              </h3>
              <p className="text-[12px] text-[#64748b]">
                Completed, Pending, In Progress &amp; Overdue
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
                    stroke="#f1f5f9"
                    strokeWidth="14"
                  />
                  {kpis.total_tasks > 0 && (
                    <>
                      <circle
                        cx="64"
                        cy="64"
                        r={radius}
                        fill="none"
                        stroke="#16a34a"
                        strokeWidth="14"
                        strokeDasharray={`${completedLen} ${circumference}`}
                        strokeDashoffset={0}
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r={radius}
                        fill="none"
                        stroke="#2563eb"
                        strokeWidth="14"
                        strokeDasharray={`${inProgressLen} ${circumference}`}
                        strokeDashoffset={-completedLen}
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r={radius}
                        fill="none"
                        stroke="#ea580c"
                        strokeWidth="14"
                        strokeDasharray={`${pendingLen} ${circumference}`}
                        strokeDashoffset={-(completedLen + inProgressLen)}
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r={radius}
                        fill="none"
                        stroke="#dc2626"
                        strokeWidth="14"
                        strokeDasharray={`${overdueLen} ${circumference}`}
                        strokeDashoffset={
                          -(completedLen + inProgressLen + pendingLen)
                        }
                      />
                    </>
                  )}
                </svg>
                <div className="absolute text-center">
                  <div className="text-[22px] font-bold text-[#0f172a] leading-tight">
                    {kpis.total_tasks}
                  </div>
                  <div className="text-[11px] text-[#64748b]">Total Tasks</div>
                </div>
              </div>
            </div>

            <div className="border-t border-[#e2e8f0] pt-3 grid grid-cols-2 gap-2 text-[12px] text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#16a34a]" />
                Completed ({kpis.completed_tasks})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" />
                In Progress ({kpis.in_progress_tasks})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ea580c]" />
                Pending ({kpis.pending_tasks})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#dc2626]" />
                Overdue ({kpis.overdue_tasks})
              </span>
            </div>
          </div>

          {/* Department-Wise Task Completion */}
          <div className="lg:col-span-7 bg-white border border-[#e2e8f0] rounded-[12px] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[15px] font-semibold text-[#0f172a]">
                  Department-Wise Task Completion
                </h3>
                <p className="text-[12px] text-[#64748b]">
                  Completion rate across academic departments
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/coordinator/master/departments')}
                className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
              >
                Compare All
              </button>
            </div>

            {data?.department_progress?.length ? (
              <div className="space-y-4">
                {data.department_progress.map((dept) => (
                  <div key={dept.department} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-medium text-[#0f172a]">
                        {dept.department}
                      </span>
                      <span className="font-medium text-[#475569]">
                        {dept.pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#f1f5f9] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          dept.pct >= 85
                            ? 'bg-[#0d9488]'
                            : dept.pct >= 60
                              ? 'bg-[#2563eb]'
                              : 'bg-[#ea580c]'
                        }`}
                        style={{ width: `${dept.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center text-[13px] text-[#64748b]">
                Department progress will appear here once tasks are assigned.
              </div>
            )}
          </div>
        </div>

        {/* Bottom 3 Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Highest Completion Faculty */}
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-3">
            <h3 className="text-[14px] font-semibold text-[#0f172a]">
              Highest Completion Faculty
            </h3>
            {data?.highest_completion_faculty?.length ? (
              <div className="space-y-2.5">
                {data.highest_completion_faculty.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-[13px] font-medium text-[#0f172a]">
                        {f.full_name}
                      </div>
                      <div className="text-[12px] text-[#64748b]">
                        {f.department} · {f.completed}/{f.total}
                      </div>
                    </div>
                    <span className="text-[13px] font-semibold text-[#16a34a]">
                      {f.pct}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[#64748b] py-3">
                No faculty task records yet.
              </p>
            )}
          </div>

          {/* Faculty with Pending Tasks */}
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-3">
            <h3 className="text-[14px] font-semibold text-[#0f172a]">
              Faculty with Pending Tasks
            </h3>
            {data?.pending_faculty?.length ? (
              <div className="space-y-2.5">
                {data.pending_faculty.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] p-3 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-[13px] font-medium text-[#0f172a]">
                        {f.full_name}
                      </div>
                      <div className="text-[12px] text-[#dc2626]">
                        {f.department} · {f.pending} pending ({f.overdue} overdue)
                      </div>
                    </div>
                    <span className="text-[13px] font-semibold text-[#dc2626]">
                      {f.pct}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[#64748b] py-3">
                No pending faculty tasks.
              </p>
            )}
          </div>

          {/* Recently Uploaded Documents */}
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-[#0f172a]">
                Recently Uploaded Documents
              </h3>
              <button
                type="button"
                onClick={() => navigate('/coordinator/repository')}
                className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
              >
                All
              </button>
            </div>
            {data?.recent_documents?.length ? (
              <div className="space-y-2.5">
                {data.recent_documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3"
                  >
                    <div className="text-[13px] font-medium text-[#0f172a] truncate">
                      {doc.file_name}
                    </div>
                    <div className="text-[12px] text-[#64748b] mt-0.5">
                      {doc.uploaded_by_name} · {doc.criterion}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[#64748b] py-3">
                No documents uploaded yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
