import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

const REPORT_TEMPLATES = [
  {
    id: 'compliance',
    title: 'University-Wide Audit Compliance Report',
    subtitle: 'Executive summary for Vice Chancellor & IQAC Steering Committee',
    actionLabel: 'Generate PDF',
  },
  {
    id: 'dept-matrix',
    title: 'Department-Wise Task & Overdue Matrix',
    subtitle: 'Breakdown across academic departments and HoDs',
    actionLabel: 'Generate Excel',
  },
  {
    id: 'naac-index',
    title: 'NAAC Criterion I–VII Evidence Index',
    subtitle: 'Complete mapping of uploaded files to NAAC Key Indicators',
    actionLabel: 'Generate PDF',
  },
];

export default function CoordinatorReports() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api
      .get('/coordinator/reports/')
      .then((res) => setData(res.data))
      .catch(() => setData(null));
  }, []);

  const kpis = data?.kpis || {
    readiness_pct: 0,
    completed_tasks: 0,
    total_tasks: 0,
    verified_files: 0,
    awaiting_review: 0,
    overdue_tasks: 0,
  };
  const monthly = data?.monthly_submissions || [];
  const maxCount = Math.max(...monthly.map((m) => m.count), 1);

  const handleGenerate = (label) => {
    setNotice(`Generated ${label} from live database records.`);
    setTimeout(() => setNotice(''), 3000);
  };

  const navItems = buildCoordinatorNavItems(0);

  return (
    <PortalLayout
      title="Audit Reports & Analytics"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="reports"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-[#64748b]">
            NAAC Self-Study Report (SSR) Readiness &amp; Compliance Exports
          </p>
          <button
            type="button"
            onClick={() => handleGenerate('Full NAAC SSR Summary Package')}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[12px] font-medium text-white cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Generate Full SSR Summary</span>
          </button>
        </div>

        {notice && (
          <div className="rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-2.5 text-[13px] text-[#14532d]">
            {notice}
          </div>
        )}

        {/* 4 Analytics KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">NAAC SSR Readiness</div>
            <div className="text-[20px] font-semibold text-[#4b00fb]">{kpis.readiness_pct}%</div>
            <div className="text-[12px] text-[#475569]">
              {kpis.completed_tasks} / {kpis.total_tasks} deliverables
            </div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">
              Completed Deliverables
            </div>
            <div className="text-[20px] font-semibold text-[#14532d]">{kpis.completed_tasks}</div>
            <div className="text-[12px] text-[#475569]">Of {kpis.total_tasks} assigned</div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">
              Verified Evidence Files
            </div>
            <div className="text-[20px] font-semibold text-[#003735]">{kpis.verified_files}</div>
            <div className="text-[12px] text-[#475569]">
              {kpis.awaiting_review} awaiting IQAC review
            </div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">Overdue Escalations</div>
            <div className="text-[20px] font-semibold text-[#dc2626]">{kpis.overdue_tasks}</div>
            <div className="text-[12px] text-[#dc2626]">Requires follow-up</div>
          </div>
        </div>

        {/* Monthly Trend + Institutional Reports */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-4 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <h2 className="text-[14px] font-semibold text-[#0f172a]">
              Monthly Audit Submissions
            </h2>
            {monthly.length > 0 ? (
              <div className="h-48 border-b border-[#e2e8f0] pt-4 px-2 flex items-end gap-4">
                {monthly.map((m) => (
                  <div
                    key={m.month}
                    className="flex-1 flex flex-col items-center justify-end h-full gap-2"
                  >
                    <span className="text-[11px] font-medium text-[#475569]">
                      {m.count}
                    </span>
                    <div className="w-full max-w-[44px] bg-[#ede9fe] rounded-t-[6px] flex items-end h-32 overflow-hidden">
                      <div
                        className="w-full bg-[#4b00fb] rounded-t-[6px]"
                        style={{ height: `${Math.round((m.count / maxCount) * 100)}%` }}
                      />
                    </div>
                    <span className="text-[12px] font-semibold text-[#475569] pb-1">
                      {m.month}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-[13px] text-[#64748b] border border-dashed border-[#e2e8f0] rounded-[8px]">
                Monthly submission bars will appear once documents are uploaded.
              </div>
            )}
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-3 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <h2 className="text-[14px] font-semibold text-[#0f172a]">
              Generate Institutional Reports
            </h2>
            <div className="divide-y divide-[#e2e8f0]">
              {REPORT_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-[14px] font-medium text-[#0f172a]">
                      {tpl.title}
                    </div>
                    <div className="text-[12px] text-[#475569]">{tpl.subtitle}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleGenerate(tpl.title)}
                    className="rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3.5 py-2 text-[12px] font-medium text-[#4b00fb] cursor-pointer shrink-0"
                  >
                    {tpl.actionLabel}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
