import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import { buildDeanNavItems, DEAN_ROUTE_MAP } from '../utils/deanNav';

const DEMO_DEAN_DATA = {
  kpis: {
    completion_pct: 68,
    completed_tasks: 218,
    total_tasks: 320,
    awaiting_dean_review: 3,
    coordinator_queue: 4,
    rejected_resubmit: 5,
    under_review_tasks: 62,
    pending_tasks: 35,
  },
  priority_approvals: [
    {
      id: 1,
      title: 'ICT Classroom & Lab Utilisation Log',
      faculty: 'Dr. Rajesh Kumar',
      department: 'Computer Science',
      approved_date: 'Approved 21 Dec',
    },
    {
      id: 2,
      title: 'ICSSR Minor Research Project Sanction',
      faculty: 'Dr. Priya Sharma',
      department: 'Commerce',
      approved_date: 'Approved 21 Dec',
    },
    {
      id: 3,
      title: 'Biosafety & Institutional Ethics Minutes',
      faculty: 'Dr. Meenakshi Iyer',
      department: 'Biotechnology',
      approved_date: 'Approved 20 Dec',
    },
  ],
  coordinator_status: {
    sla: '96% SLA',
    name: 'Prof. Arvind Deshmukh',
    summary: '240 / 320 first-level reviews completed',
  },
  faculty_status: {
    badge: '45 Faculty',
    summary: '8 departments · 14 overdue tasks requiring follow-up',
  },
};

export default function DeanDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.isDemo) {
      setData(DEMO_DEAN_DATA);
      setLoading(false);
      return;
    }
    let mounted = true;
    api
      .get('/dashboard/dean/')
      .then((res) => {
        if (!mounted) return;
        setData(res.data);
      })
      .catch(() => {
        if (mounted) {
          setData({
            kpis: {
              completion_pct: 0,
              completed_tasks: 0,
              total_tasks: 0,
              awaiting_dean_review: 0,
              coordinator_queue: 0,
              rejected_resubmit: 0,
              under_review_tasks: 0,
              pending_tasks: 0,
            },
            priority_approvals: [],
            coordinator_status: {
              sla: '—',
              name: 'IQAC Coordinator',
              summary: 'Unable to load coordinator summary',
            },
            faculty_status: {
              badge: '0 Faculty',
              summary: 'Unable to load faculty summary',
            },
          });
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [user?.isDemo]);

  const kpis = data?.kpis || DEMO_DEAN_DATA.kpis;

  const unreadNotifications = data?.unread_notifications ?? 0;
  const navItems = buildDeanNavItems(unreadNotifications, 'dashboard');

  // 4-segment donut math
  const total = Math.max(kpis.total_tasks, 1);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const completedLen = (kpis.completed_tasks / total) * circumference;
  const underReviewLen = (kpis.under_review_tasks / total) * circumference;
  const pendingLen = (kpis.pending_tasks / total) * circumference;
  const rejectedLen = (kpis.rejected_resubmit / total) * circumference;

  return (
    <PortalLayout
      title="Dean Audit Oversight Dashboard"
      workspaceLabel="Dean Oversight"
      navItems={navItems}
      activeKey="dashboard"
      onSelectNav={(key) => navigate(DEAN_ROUTE_MAP[key])}
      brandBgClass="bg-[#16a6a0]"
      avatarClass="bg-[#16a6a0] text-white"
      unreadNotifications={unreadNotifications}
    >
      <div className="max-w-[1200px] mx-auto space-y-5">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold text-[#0f172a]">
              Department-Wide NAAC Cycle III Overview
            </h2>
            <p className="text-[13px] text-[#64748b] mt-0.5">
              Tasks are marked Completed only after both Coordinator and Dean approvals.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/dean/approvals')}
            className="inline-flex items-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2.5 text-[13px] font-medium text-white cursor-pointer self-start sm:self-auto"
          >
            <BadgeCheck className="w-4 h-4" />
            <span>Open Approval Queue ({kpis.awaiting_dean_review})</span>
          </button>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5">
            <div className="text-[12px] font-medium text-[#475569]">
              Audit Completion
            </div>
            <div className="text-[32px] font-bold text-[#4b00fb] mt-2 leading-none">
              {loading ? '—' : `${kpis.completion_pct}%`}
            </div>
            <div className="text-[12px] text-[#64748b] mt-2">
              {kpis.completed_tasks} / {kpis.total_tasks} Fully Approved
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5">
            <div className="text-[12px] font-medium text-[#475569]">
              Awaiting Dean Review
            </div>
            <div className="text-[32px] font-bold text-[#142b4a] mt-2 leading-none">
              {loading ? '—' : kpis.awaiting_dean_review}
            </div>
            <div className="text-[12px] text-[#2864b4] mt-2">
              Coordinator-verified
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5">
            <div className="text-[12px] font-medium text-[#475569]">
              Coordinator Queue
            </div>
            <div className="text-[32px] font-bold text-[#9a3412] mt-2 leading-none">
              {loading ? '—' : kpis.coordinator_queue}
            </div>
            <div className="text-[12px] text-[#9a3412] mt-2">
              In first-level review
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5">
            <div className="text-[12px] font-medium text-[#475569]">
              Rejected / Resubmit
            </div>
            <div className="text-[32px] font-bold text-[#dc2626] mt-2 leading-none">
              {loading ? '—' : kpis.rejected_resubmit}
            </div>
            <div className="text-[12px] text-[#dc2626] mt-2">
              Returned with comments
            </div>
          </div>
        </div>

        {/* Main 2-Column Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Audit Progress Summary Donut */}
          <div className="lg:col-span-5 bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-[15px] font-semibold text-[#0f172a]">
                Audit Progress Summary
              </h3>
              <p className="text-[12px] text-[#64748b]">
                Across {kpis.total_tasks} university NAAC tasks
              </p>
            </div>

            <div className="my-8 flex items-center justify-center">
              <div className="relative h-[156px] w-[156px] flex items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128">
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth="14"
                  />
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
                    strokeDasharray={`${underReviewLen} ${circumference}`}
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
                    strokeDashoffset={-(completedLen + underReviewLen)}
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth="14"
                    strokeDasharray={`${rejectedLen} ${circumference}`}
                    strokeDashoffset={-(completedLen + underReviewLen + pendingLen)}
                  />
                </svg>
                <div className="absolute text-center">
                  <div className="text-[24px] font-bold text-[#0f172a] leading-tight">
                    {kpis.completion_pct}%
                  </div>
                  <div className="text-[11px] text-[#64748b]">Fully Approved</div>
                </div>
              </div>
            </div>

            <div className="border-t border-[#e2e8f0] pt-4 grid grid-cols-2 gap-2.5 text-[12px] text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#16a34a]" />
                Completed ({kpis.completed_tasks})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" />
                Under Review ({kpis.under_review_tasks})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ea580c]" />
                Pending ({kpis.pending_tasks})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#dc2626]" />
                Rejected ({kpis.rejected_resubmit})
              </span>
            </div>
          </div>

          {/* Right: Priority Dean Approvals + Status Cards */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#0f172a]">
                    Priority Dean Approvals
                  </h3>
                  <p className="text-[12px] text-[#64748b]">
                    Coordinator-verified submissions ready for final sign-off
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/dean/approvals')}
                  className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
                >
                  View All ({kpis.awaiting_dean_review})
                </button>
              </div>

              <div className="space-y-2.5">
                {(data?.priority_approvals || []).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#0f172a] truncate">
                        {item.title}
                      </div>
                      <div className="text-[12px] text-[#64748b] mt-0.5">
                        {item.faculty} · {item.department} · {item.approved_date}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/dean/approvals')}
                      className="rounded-[6px] bg-[#4b00fb] hover:bg-[#3f00d4] px-3.5 py-1.5 text-[12px] font-medium text-white shrink-0 cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                ))}
                {!loading && !(data?.priority_approvals || []).length && (
                  <div className="rounded-[8px] border border-dashed border-[#e2e8f0] px-4 py-6 text-center text-[13px] text-[#64748b]">
                    No coordinator-verified submissions currently awaiting Dean sign-off.
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[14px] font-semibold text-[#0f172a]">
                      Coordinator Status
                    </h4>
                    <span className="rounded-full bg-[#dcfce7] text-[#15803d] px-2.5 py-0.5 text-[11px] font-semibold">
                      {data?.coordinator_status?.sla}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#64748b] leading-5">
                    {data?.coordinator_status?.name} ·{' '}
                    {data?.coordinator_status?.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/dean/coordinator-status')}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer self-start"
                >
                  <span>Inspect Coordinator Work</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[14px] font-semibold text-[#0f172a]">
                      Faculty &amp; Staff Status
                    </h4>
                    <span className="rounded-full bg-[#dbeafe] text-[#1d4ed8] px-2.5 py-0.5 text-[11px] font-semibold">
                      {data?.faculty_status?.badge}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#64748b] leading-5">
                    {data?.faculty_status?.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/dean/faculty-status')}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer self-start"
                >
                  <span>View All Faculty Status</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
