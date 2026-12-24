import { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import { DEMO_COORDINATOR_RESPONSIBILITIES } from '../data/deanDemoData';
import { buildDeanNavItems, DEAN_ROUTE_MAP } from '../utils/deanNav';

export default function DeanCoordinatorStatus() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [coordinator, setCoordinator] = useState({
    name: 'Prof. Arvind Deshmukh',
    initials: 'AD',
    role_label: 'IQAC Audit Coordinator (Level-1 Reviewer)',
  });
  const [kpis, setKpis] = useState({
    tasks_allocated: 0,
    level1_completed: 0,
    pending_first_level: 0,
    overdue_followups: 0,
    criteria_count: 7,
  });
  const [responsibilities, setResponsibilities] = useState([]);
  const [awaitingReview, setAwaitingReview] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [note, setNote] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (user?.isDemo) {
      setCoordinator({
        name: 'Prof. Arvind Deshmukh',
        initials: 'AD',
        role_label: 'IQAC Audit Coordinator (Level-1 Reviewer)',
      });
      setKpis({
        tasks_allocated: 320,
        level1_completed: 240,
        pending_first_level: 4,
        overdue_followups: 14,
        criteria_count: 7,
      });
      setResponsibilities(DEMO_COORDINATOR_RESPONSIBILITIES);
      setAwaitingReview(3);
      setLoading(false);
      return;
    }
    let mounted = true;
    api
      .get('/dean/coordinator-status/')
      .then((res) => {
        if (!mounted) return;
        if (res.data?.coordinator) setCoordinator(res.data.coordinator);
        if (res.data?.kpis) setKpis(res.data.kpis);
        setResponsibilities(res.data?.responsibilities || []);
        setAwaitingReview(res.data?.awaiting_dean_review ?? 0);
      })
      .catch(() => {
        if (mounted) setResponsibilities([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [user?.isDemo]);

  const handleSendFollowUp = async (e) => {
    e.preventDefault();
    if (user?.isDemo) {
      setSentMessage(`Priority follow-up notification sent to ${coordinator.name}.`);
      setNote('');
      setShowFollowUpModal(false);
      return;
    }
    setSending(true);
    try {
      const res = await api.post('/dean/coordinator-status/follow-up/', {
        note: note.trim(),
      });
      setSentMessage(
        res.data?.detail || `Priority follow-up notification sent to ${coordinator.name}.`
      );
      setNote('');
      setShowFollowUpModal(false);
    } catch {
      setSentMessage('Unable to send priority follow-up notification.');
    } finally {
      setSending(false);
    }
  };

  return (
    <PortalLayout
      title="Audit Coordinator Status"
      workspaceLabel="Dean Oversight"
      navItems={buildDeanNavItems(awaitingReview)}
      activeKey="coordinator-status"
      onSelectNav={(key) => navigate(DEAN_ROUTE_MAP[key])}
      brandBgClass="bg-[#16a6a0]"
      avatarClass="bg-[#16a6a0] text-white"
    >
      <div className="max-w-[1200px] mx-auto space-y-5">
        {sentMessage && (
          <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] text-emerald-800">
            {sentMessage}
          </div>
        )}

        {/* Coordinator Card */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-full bg-[#dbeafe] text-[#1d4ed8] flex items-center justify-center text-[15px] font-bold shrink-0">
              {coordinator.initials}
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#0f172a]">
                {coordinator.name}
              </h2>
              <p className="text-[12px] text-[#64748b]">
                {coordinator.role_label}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowFollowUpModal(true)}
            className="inline-flex items-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2.5 text-[13px] font-medium text-white cursor-pointer self-start sm:self-auto"
          >
            <Bell className="w-4 h-4" />
            <span>Send Priority Follow-Up</span>
          </button>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5">
            <div className="text-[12px] font-medium text-[#475569]">
              Tasks Allocated
            </div>
            <div className="text-[32px] font-bold text-[#0f172a] mt-2 leading-none">
              {loading ? '—' : kpis.tasks_allocated}
            </div>
            <div className="text-[12px] text-[#64748b] mt-2">
              Across {kpis.criteria_count} NAAC Criteria
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5">
            <div className="text-[12px] font-medium text-[#475569]">
              Level-1 Reviews Completed
            </div>
            <div className="text-[32px] font-bold text-[#16a34a] mt-2 leading-none">
              {loading ? '—' : kpis.level1_completed}
            </div>
            <div className="text-[12px] text-[#16a34a] mt-2">
              Forwarded or resolved
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5">
            <div className="text-[12px] font-medium text-[#475569]">
              Pending First-Level Review
            </div>
            <div className="text-[32px] font-bold text-[#9a3412] mt-2 leading-none">
              {loading ? '—' : kpis.pending_first_level}
            </div>
            <div className="text-[12px] text-[#9a3412] mt-2">
              Awaiting coordinator sign-off
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5">
            <div className="text-[12px] font-medium text-[#475569]">
              Overdue Faculty Follow-Ups
            </div>
            <div className="text-[32px] font-bold text-[#dc2626] mt-2 leading-none">
              {loading ? '—' : kpis.overdue_followups}
            </div>
            <div className="text-[12px] text-[#dc2626] mt-2">
              Requiring escalation
            </div>
          </div>
        </div>

        {/* Responsibilities Table */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] overflow-hidden">
          <div className="p-5 border-b border-[#e2e8f0]">
            <h3 className="text-[16px] font-bold text-[#0f172a]">
              Coordinator Assigned Responsibilities
            </h3>
            <p className="text-[12px] text-[#64748b] mt-0.5">
              Core administrative &amp; NAAC Cycle III deliverables tracked by the
              Dean
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                <tr>
                  <th className="py-3 px-5">RESPONSIBILITY / DELIVERABLE</th>
                  <th className="py-3 px-5">TARGET DATE</th>
                  <th className="py-3 px-5">PROGRESS</th>
                  <th className="py-3 px-5 text-right">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {responsibilities.map((row) => (
                  <tr key={row.id}>
                    <td className="py-4 px-5">
                      <div className="font-semibold text-[#0f172a]">
                        {row.title}
                      </div>
                      <div className="text-[12px] text-[#64748b]">
                        {row.subtitle}
                      </div>
                    </td>
                    <td className="py-4 px-5 text-[#475569] whitespace-nowrap">
                      {row.target_date}
                    </td>
                    <td className="py-4 px-5 min-w-[200px]">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-[#f1f5f9] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              row.progress >= 90
                                ? 'bg-[#16a34a]'
                                : row.progress >= 50
                                  ? 'bg-[#2563eb]'
                                  : 'bg-[#ea580c]'
                            }`}
                            style={{ width: `${row.progress}%` }}
                          />
                        </div>
                        <span className="text-[12px] font-semibold text-[#0f172a] w-9 text-right">
                          {row.progress}%
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          row.status === 'Completed'
                            ? 'bg-[#dcfce7] text-[#15803d]'
                            : row.status === 'In Progress'
                              ? 'bg-[#dbeafe] text-[#1d4ed8]'
                              : 'bg-[#ffedd5] text-[#c2410c]'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showFollowUpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[420px] bg-white border border-[#e2e8f0] rounded-[16px] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold text-[#0f172a]">
                Send Priority Follow-Up
              </h3>
              <button
                type="button"
                onClick={() => setShowFollowUpModal(false)}
                className="p-1 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSendFollowUp} className="space-y-3">
              <textarea
                rows={3}
                required
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Enter follow-up note for Prof. Arvind Deshmukh..."
                className="w-full rounded-[8px] border border-[#e2e8f0] p-3 text-[13px] focus:border-[#4b00fb] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFollowUpModal(false)}
                  className="rounded-[8px] border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#475569] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
                >
                  {sending ? 'Sending...' : 'Send Follow-Up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
