import { useEffect, useState } from 'react';
import { Check, ExternalLink, Eye, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import {
  DEMO_AUDIT_TRAIL_CARDS,
  DEMO_PENDING_APPROVALS,
} from '../data/deanDemoData';
import { buildDeanNavItems, DEAN_ROUTE_MAP } from '../utils/deanNav';

export default function DeanApprovals() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('PENDING');
  const [pendingList, setPendingList] = useState([]);
  const [approvedList, setApprovedList] = useState([]);
  const [rejectedList, setRejectedList] = useState([]);
  const [trailCards, setTrailCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [submittingId, setSubmittingId] = useState(null);

  const [previewItem, setPreviewItem] = useState(null);
  const [rejectItem, setRejectItem] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    if (user?.isDemo) {
      setPendingList(DEMO_PENDING_APPROVALS);
      setApprovedList([
        {
          id: 201,
          faculty: 'Dr. Anjali Nair',
          department: 'Management',
          title: 'MBA Placement Record Verification',
          file_name: 'MBA_Placement_Record_2026.xlsx',
          coordinator_review: 'Approved by Prof. Deshmukh',
          reviewed_at: '19 Dec 2026 · 02:15 PM',
        },
        {
          id: 202,
          faculty: 'Dr. Meenakshi Iyer',
          department: 'Biotechnology',
          title: 'DBT Sponsored Research Grant Utilisation',
          file_name: 'DBT_Grant_UC_2026.pdf',
          coordinator_review: 'Approved by Prof. Deshmukh',
          reviewed_at: '18 Dec 2026 · 04:10 PM',
        },
      ]);
      setRejectedList([
        {
          id: 301,
          faculty: 'Dr. Suresh Rao',
          department: 'Physics',
          title: 'Physics Lab Calibration Certificate',
          file_name: 'Physics_Lab_Calibration_Draft.pdf',
          coordinator_review: 'Approved by Prof. Deshmukh',
          reviewed_at: '19 Dec 2026 · 03:30 PM',
          reason: 'NABL accreditation seal missing on page 3.',
        },
        {
          id: 302,
          faculty: 'Dr. Rajesh Kumar',
          department: 'Computer Science',
          title: 'MoU & Industry Collaboration Report',
          file_name: 'MoU_TechVista_2026.pdf',
          coordinator_review: 'Approved by Prof. Deshmukh',
          reviewed_at: '18 Dec 2026 · 11:00 AM',
          reason: 'MoU expired in March 2026; attach renewed agreement.',
        },
      ]);
      setTrailCards(DEMO_AUDIT_TRAIL_CARDS);
      setLoading(false);
      return;
    }

    let mounted = true;
    api
      .get('/dean/approvals/')
      .then((res) => {
        if (!mounted) return;
        setPendingList(res.data?.pending || []);
        setApprovedList(res.data?.approved || []);
        setRejectedList(res.data?.rejected || []);
        setTrailCards(res.data?.trail_cards || []);
      })
      .catch(() => {
        if (mounted) setActionError('Unable to load approval queue.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [user?.isDemo]);

  const handleApprove = async (item) => {
    setActionError('');
    if (user?.isDemo) {
      setPendingList((prev) => prev.filter((x) => x.id !== item.id));
      setApprovedList((prev) => [item, ...prev]);
      setTrailCards((prev) => [
        {
          id: Date.now(),
          header: `${item.file_name} · Uploaded by ${item.faculty} (Faculty)`,
          badge: 'Fully Approved (Completed)',
          badgeType: 'approved',
          trail: `Stage 1: Uploaded → Stage 2: ${item.coordinator_review} (${item.reviewed_at}) → Stage 3: Dean Approved (Just now: "Final sign-off granted").`,
        },
        ...prev,
      ]);
      return;
    }

    setSubmittingId(item.id);
    try {
      const res = await api.post(`/dean/approvals/${item.id}/decision/`, {
        decision: 'approve',
      });
      setPendingList((prev) => prev.filter((x) => x.id !== item.id));
      setApprovedList((prev) => [res.data.item, ...prev]);
      setTrailCards((prev) => [
        res.data.trail_card,
        ...prev.filter((c) => c.id !== res.data.trail_card.id),
      ]);
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Unable to approve submission.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectItem) return;
    const reasonText = rejectReason.trim() || 'Returned for corrections.';
    setActionError('');

    if (user?.isDemo) {
      setPendingList((prev) => prev.filter((x) => x.id !== rejectItem.id));
      setRejectedList((prev) => [
        { ...rejectItem, reason: reasonText },
        ...prev,
      ]);
      setTrailCards((prev) => [
        {
          id: Date.now(),
          header: `${rejectItem.file_name} · Uploaded by ${rejectItem.faculty} (Faculty)`,
          badge: 'Rejected by Dean',
          badgeType: 'rejected',
          trail: `Stage 1: Uploaded → Stage 2: ${rejectItem.coordinator_review} → Stage 3: Dean Rejected (Just now: "${reasonText}").`,
        },
        ...prev,
      ]);
      setRejectItem(null);
      setRejectReason('');
      return;
    }

    setSubmittingId(rejectItem.id);
    try {
      const res = await api.post(`/dean/approvals/${rejectItem.id}/decision/`, {
        decision: 'reject',
        comment: reasonText,
      });
      setPendingList((prev) => prev.filter((x) => x.id !== rejectItem.id));
      setRejectedList((prev) => [res.data.item, ...prev]);
      setTrailCards((prev) => [
        res.data.trail_card,
        ...prev.filter((c) => c.id !== res.data.trail_card.id),
      ]);
      setRejectItem(null);
      setRejectReason('');
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Unable to reject submission.');
    } finally {
      setSubmittingId(null);
    }
  };

  const currentRows =
    tab === 'PENDING'
      ? pendingList
      : tab === 'APPROVED'
        ? approvedList
        : rejectedList;

  return (
    <PortalLayout
      title="Second-Level Approvals & Audit Trail"
      workspaceLabel="Dean Oversight"
      navItems={buildDeanNavItems(pendingList.length)}
      activeKey="pending-approvals"
      onSelectNav={(key) => navigate(DEAN_ROUTE_MAP[key])}
      brandBgClass="bg-[#16a6a0]"
      avatarClass="bg-[#16a6a0] text-white"
    >
      <div className="max-w-[1200px] mx-auto space-y-5">
        {actionError && (
          <p className="text-[13px] font-medium text-red-600">{actionError}</p>
        )}
        {/* Tabs + Table Card */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('PENDING')}
              className={`rounded-[8px] px-4 py-2 text-[12px] font-semibold transition cursor-pointer ${
                tab === 'PENDING'
                  ? 'bg-[#4b00fb] text-white'
                  : 'bg-[#f1f5f9] text-[#475569] hover:text-[#0f172a]'
              }`}
            >
              Pending Dean Approval ({pendingList.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('APPROVED')}
              className={`rounded-[8px] px-4 py-2 text-[12px] font-semibold transition cursor-pointer ${
                tab === 'APPROVED'
                  ? 'bg-[#4b00fb] text-white'
                  : 'bg-[#f1f5f9] text-[#475569] hover:text-[#0f172a]'
              }`}
            >
              Fully Approved Documents ({approvedList.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('REJECTED')}
              className={`rounded-[8px] px-4 py-2 text-[12px] font-semibold transition cursor-pointer ${
                tab === 'REJECTED'
                  ? 'bg-[#4b00fb] text-white'
                  : 'bg-[#f1f5f9] text-[#475569] hover:text-[#0f172a]'
              }`}
            >
              Rejected / Resubmissions ({rejectedList.length})
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#e2e8f0] text-[12px] font-medium text-[#64748b]">
                <tr>
                  <th className="py-3 pr-4">Faculty &amp; Dept</th>
                  <th className="py-3 pr-4">Task &amp; Document</th>
                  <th className="py-3 pr-4">Coordinator Review</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {currentRows.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3.5 pr-4">
                      <div className="font-semibold text-[#0f172a]">
                        {item.faculty}
                      </div>
                      <div className="text-[12px] text-[#64748b]">
                        {item.department}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="font-semibold text-[#0f172a]">
                        {item.title}
                      </div>
                      <div className="font-mono-code text-[12px] text-[#64748b]">
                        {item.file_name}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="text-[#0f172a]">
                        {item.coordinator_review}
                      </div>
                      <div className="text-[12px] text-[#64748b]">
                        {item.reviewed_at}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      {tab === 'PENDING' ? (
                        <span className="inline-block rounded-full bg-[#dbeafe] text-[#1d4ed8] px-3 py-1 text-[11px] font-semibold">
                          Pending Dean Approval
                        </span>
                      ) : tab === 'APPROVED' ? (
                        <span className="inline-block rounded-full bg-[#dcfce7] text-[#15803d] px-3 py-1 text-[11px] font-semibold">
                          Fully Approved
                        </span>
                      ) : (
                        <span className="inline-block rounded-full bg-[#fee2e2] text-[#dc2626] px-3 py-1 text-[11px] font-semibold">
                          Rejected
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="p-1.5 text-[#4b00fb] hover:bg-[#ede9fe] rounded-full cursor-pointer"
                          title="Preview Document"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {tab === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              disabled={submittingId === item.id}
                              onClick={() => handleApprove(item)}
                              className="h-8 w-8 rounded-full bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-50 text-white inline-flex items-center justify-center cursor-pointer"
                              title="Approve"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={submittingId === item.id}
                              onClick={() => {
                                setRejectItem(item);
                                setRejectReason('');
                              }}
                              className="h-8 w-8 rounded-full bg-[#ea580c] hover:bg-[#c2410c] disabled:opacity-50 text-white inline-flex items-center justify-center cursor-pointer"
                              title="Reject"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && !currentRows.length && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#64748b]">
                      No submissions in this queue.
                    </td>
                  </tr>
                )}
                {loading && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#64748b]">
                      Loading approval queue...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Complete Approval History & Accountability Log */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-3">
          <h3 className="text-[16px] font-bold text-[#0f172a]">
            Complete Approval History &amp; Accountability Log
          </h3>
          <div className="space-y-3">
            {trailCards.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-[10px] border p-4 space-y-1.5 ${
                  entry.badgeType === 'rejected'
                    ? 'border-[#fecaca] bg-[#fef2f2]/60'
                    : 'border-[#e2e8f0] bg-[#f8fafc]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[13px] font-semibold text-[#0f172a]">
                    {entry.header}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      entry.badgeType === 'rejected'
                        ? 'bg-[#fee2e2] text-[#dc2626]'
                        : 'bg-[#dcfce7] text-[#15803d]'
                    }`}
                  >
                    {entry.badge}
                  </span>
                </div>
                <p
                  className={`text-[12px] ${
                    entry.badgeType === 'rejected'
                      ? 'text-[#b91c1c]'
                      : 'text-[#475569]'
                  }`}
                >
                  {entry.trail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[460px] bg-white border border-[#e2e8f0] rounded-[16px] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold text-[#0f172a]">
                {previewItem.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-[13px] space-y-2 text-[#475569]">
              <div>
                <strong>Faculty:</strong> {previewItem.faculty} (
                {previewItem.department})
              </div>
              <div>
                <strong>File:</strong>{' '}
                <span className="font-mono-code">{previewItem.file_name}</span>
              </div>
              <div>
                <strong>Level 1 Review:</strong>{' '}
                {previewItem.coordinator_review} ({previewItem.reviewed_at})
              </div>
              {previewItem.reason && (
                <div className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] p-3 text-[#b91c1c]">
                  <strong>Rejection Reason:</strong> {previewItem.reason}
                </div>
              )}
              {previewItem.web_view_link && (
                <a
                  href={previewItem.web_view_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#4b00fb] hover:underline pt-1"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Uploaded Document</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[420px] bg-white border border-[#e2e8f0] rounded-[16px] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold text-[#0f172a]">
                Return for Resubmission
              </h3>
              <button
                type="button"
                onClick={() => setRejectItem(null)}
                className="p-1 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[12px] text-[#64748b]">
              Provide feedback for <strong>{rejectItem.title}</strong> (
              {rejectItem.faculty}).
            </p>
            <form onSubmit={handleConfirmReject} className="space-y-3">
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Enter rejection reason or required corrections..."
                className="w-full rounded-[8px] border border-[#e2e8f0] p-3 text-[13px] focus:border-[#4b00fb] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectItem(null)}
                  className="rounded-[8px] border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#475569] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-[8px] bg-[#ea580c] hover:bg-[#c2410c] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
                >
                  Confirm Reject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
