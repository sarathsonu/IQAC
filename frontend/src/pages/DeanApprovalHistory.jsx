import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import { DEMO_APPROVAL_HISTORY } from '../data/deanDemoData';
import { buildDeanNavItems, DEAN_ROUTE_MAP } from '../utils/deanNav';

const DECISION_BADGE = {
  'Forwarded to Dean': 'bg-[#dbeafe] text-[#1d4ed8]',
  'Final Approved': 'bg-[#dcfce7] text-[#15803d]',
  Rejected: 'bg-[#fee2e2] text-[#dc2626]',
  Resubmit: 'bg-[#ffedd5] text-[#c2410c]',
};

export default function DeanApprovalHistory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [awaitingReview, setAwaitingReview] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reviewer, setReviewer] = useState('ALL');
  const [decision, setDecision] = useState('ALL');

  useEffect(() => {
    if (user?.isDemo) {
      setItems(DEMO_APPROVAL_HISTORY);
      setAwaitingReview(3);
      setLoading(false);
      return;
    }
    let mounted = true;
    api
      .get('/dean/approval-history/')
      .then((res) => {
        if (!mounted) return;
        setItems(res.data?.items || []);
        setAwaitingReview(res.data?.awaiting_dean_review ?? 0);
      })
      .catch(() => {
        if (mounted) setItems([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [user?.isDemo]);

  const reviewers = useMemo(
    () => Array.from(new Set(items.map((h) => h.reviewer))),
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((row) => {
      const matchReviewer = reviewer === 'ALL' || row.reviewer === reviewer;
      const matchDecision = decision === 'ALL' || row.decision === decision;
      return matchReviewer && matchDecision;
    });
  }, [items, reviewer, decision]);

  return (
    <PortalLayout
      title="Two-Level Approval History"
      workspaceLabel="Dean Oversight"
      navItems={buildDeanNavItems(awaitingReview)}
      activeKey="history"
      onSelectNav={(key) => navigate(DEAN_ROUTE_MAP[key])}
      brandBgClass="bg-[#16a6a0]"
      avatarClass="bg-[#16a6a0] text-white"
    >
      <div className="max-w-[1200px] mx-auto space-y-5">
        <div className="space-y-3">
          <div>
            <h2 className="text-[18px] font-bold text-[#0f172a]">
              Chronological Audit Trail
            </h2>
            <p className="text-[13px] text-[#64748b] mt-0.5">
              Immutable log of every Level-1 Coordinator and Level-2 Dean decision
              across Bharati Vidya University.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={reviewer}
              onChange={(e) => setReviewer(e.target.value)}
              className="rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 py-2 text-[13px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Reviewers</option>
              {reviewers.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              value={decision}
              onChange={(e) => setDecision(e.target.value)}
              className="rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 py-2 text-[13px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Decisions</option>
              <option value="Forwarded to Dean">Forwarded to Dean</option>
              <option value="Final Approved">Final Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Resubmit">Resubmit</option>
            </select>
          </div>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                <tr>
                  <th className="py-3.5 px-4">TIMESTAMP</th>
                  <th className="py-3.5 px-4">DOCUMENT &amp; FACULTY</th>
                  <th className="py-3.5 px-4">REVIEWER &amp; STAGE</th>
                  <th className="py-3.5 px-4">DECISION</th>
                  <th className="py-3.5 px-4">REMARKS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {loading && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#64748b]">
                      Loading approval history...
                    </td>
                  </tr>
                )}
                {!loading && !filtered.length && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#64748b]">
                      No approval history entries match your filters.
                    </td>
                  </tr>
                )}
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-[#f8fafc]/70">
                    <td className="py-3.5 px-4 font-mono-code text-[12px] text-[#475569] whitespace-nowrap">
                      {row.timestamp}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#0f172a]">
                        {row.title}
                      </div>
                      <div className="text-[12px] text-[#64748b]">{row.sub}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#0f172a]">
                        {row.reviewer}
                      </div>
                      <div className="text-[12px] text-[#64748b]">
                        {row.stage}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          DECISION_BADGE[row.decision] ||
                          'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {row.decision}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#475569]">{row.remarks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
