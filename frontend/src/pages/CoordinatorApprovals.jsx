import { useEffect, useMemo, useState } from 'react';
import { Check, Eye, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

export default function CoordinatorApprovals() {
  const navigate = useNavigate();
  const [data, setData] = useState({
    counts: { all: 0, pending_coordinator: 0, pending_dean: 0, rejected: 0, approved: 0 },
    items: [],
    history: [],
  });
  const [tab, setTab] = useState('ALL');
  const [previewItem, setPreviewItem] = useState(null);
  const [rejectItem, setRejectItem] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadQueue = () => {
    api
      .get('/coordinator/approvals/')
      .then((res) => setData(res.data))
      .catch(() => {});
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const counts = data.counts || {};
  const filtered = useMemo(() => {
    const items = data.items || [];
    if (tab === 'ALL') return items;
    return items.filter((i) => i.approval_status === tab);
  }, [data.items, tab]);

  const handleApprove = async (item) => {
    await api.post(`/coordinator/approvals/${item.id}/decision/`, {
      decision: 'approve',
    });
    loadQueue();
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectItem) return;
    await api.post(`/coordinator/approvals/${rejectItem.id}/decision/`, {
      decision: 'reject',
      comment: rejectReason.trim(),
    });
    setRejectItem(null);
    setRejectReason('');
    loadQueue();
  };

  const navItems = buildCoordinatorNavItems({
    pendingApprovals: counts.pending_coordinator,
  });

  return (
    <PortalLayout
      title="First-Level Document Approval Queue"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="approvals"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="w-full space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">
              Pending Coordinator Approval
            </div>
            <div className="text-[36px] font-bold text-[#7c2d12] leading-[44px] mt-1">
              {counts.pending_coordinator || 0}
            </div>
            <div className="text-[12px] text-[#475569]">Awaiting your first-level review</div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">
              Pending Dean Approval
            </div>
            <div className="text-[36px] font-bold text-[#1e3a8a] leading-[44px] mt-1">
              {counts.pending_dean || 0}
            </div>
            <div className="text-[12px] text-[#475569]">Forwarded to Dean</div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">
              Resubmission / Rejected
            </div>
            <div className="text-[36px] font-bold text-[#7f1d1d] leading-[44px] mt-1">
              {counts.rejected || 0}
            </div>
            <div className="text-[12px] text-[#475569]">Returned to faculty with notes</div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">
              Fully Approved (Completed)
            </div>
            <div className="text-[36px] font-bold text-[#14532d] leading-[44px] mt-1">
              {counts.approved || 0}
            </div>
            <div className="text-[12px] text-[#14532d]">
              Verified by Coordinator &amp; Dean
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-6 space-y-4 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
          <div className="border-b border-[#e2e8f0] pb-3 flex flex-wrap gap-2">
            {[
              { key: 'ALL', label: `All Submissions (${counts.all || 0})` },
              {
                key: 'PENDING_COORDINATOR',
                label: `Pending My Approval (${counts.pending_coordinator || 0})`,
              },
              {
                key: 'PENDING_DEAN',
                label: `Pending Dean Approval (${counts.pending_dean || 0})`,
              },
              { key: 'REJECTED', label: `Rejected / Resubmit (${counts.rejected || 0})` },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-3.5 py-2 rounded-[8px] text-[12px] font-medium transition cursor-pointer ${
                  tab === t.key
                    ? 'bg-[#4b00fb] text-white'
                    : 'bg-[#f1f5f9] text-[#0f172a] hover:bg-[#e2e8f0]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-semibold text-[#475569]">
                  <th className="py-2.5 px-3">Faculty &amp; Dept</th>
                  <th className="py-2.5 px-3">Task &amp; Document</th>
                  <th className="py-2.5 px-3">Submitted</th>
                  <th className="py-2.5 px-3">Current Status</th>
                  <th className="py-2.5 px-3">Review Note</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0] text-[12px]">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#f8fafc]/70">
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-medium text-[#0f172a]">{item.uploaded_by_name}</div>
                      <div className="text-[#475569]">{item.department || '—'}</div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-medium text-[#0f172a]">{item.task_title || item.criterion}</div>
                      <div className="font-mono text-[#475569]">{item.file_name}</div>
                    </td>
                    <td className="py-3.5 px-3 text-[#475569] whitespace-nowrap">
                      {item.uploaded_at?.slice(0, 10)}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {item.approval_status === 'PENDING_COORDINATOR' && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#ffedd5] text-[#7c2d12] font-semibold">
                          Pending Coordinator Approval
                        </span>
                      )}
                      {item.approval_status === 'PENDING_DEAN' && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#dbeafe] text-[#1e3a8a] font-semibold">
                          Pending Dean Approval
                        </span>
                      )}
                      {item.approval_status === 'APPROVED' && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#dcfce7] text-[#14532d] font-semibold">
                          Approved
                        </span>
                      )}
                      {item.approval_status === 'REJECTED' && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#fee2e2] text-[#7f1d1d] font-semibold">
                          Rejected
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-[#475569]">
                      {item.dean_comment || item.coordinator_comment || '—'}
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
                      {item.approval_status === 'REJECTED' ? (
                        <span className="text-[#475569]">Returned to Faculty</span>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            title="Preview"
                            className="p-1.5 rounded-[8px] text-[#475569] hover:bg-[#f1f5f9] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {item.approval_status === 'PENDING_COORDINATOR' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApprove(item)}
                                title="Approve & Forward to Dean"
                                className="p-1.5 rounded-[8px] bg-[#dcfce7] text-[#14532d] hover:bg-[#bbf7d0] cursor-pointer"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setRejectItem(item)}
                                title="Return to Faculty"
                                className="p-1.5 rounded-[8px] bg-[#fee2e2] text-[#7f1d1d] hover:bg-[#fecaca] cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[13px] text-[#64748b]">
                      No submissions in this queue.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-6 space-y-3 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
          <h2 className="text-[18px] font-semibold text-[#0f172a]">Recent Approval History</h2>
          <div className="space-y-2.5">
            {(data.history || []).map((h) => (
              <div
                key={h.id}
                className={`rounded-[8px] border p-3.5 flex flex-wrap items-center justify-between gap-2 text-[12px] ${
                  h.action === 'rejected'
                    ? 'bg-[#fee2e2]/30 border-[#dc2626]/20'
                    : 'bg-[#f8fafc] border-[#e2e8f0]'
                }`}
              >
                <div>
                  <div className="font-medium text-[#0f172a]">
                    {h.file_name} · {h.action === 'approved' ? 'Approved' : 'Rejected'} by {h.actor_name}
                  </div>
                  <div className={h.action === 'rejected' ? 'text-[#7f1d1d]' : 'text-[#475569]'}>
                    Comment: &ldquo;{h.comment}&rdquo;
                  </div>
                </div>
                <div className="text-[#475569]">{h.created_at?.slice(0, 10)}</div>
              </div>
            ))}
            {(data.history || []).length === 0 && (
              <p className="text-[13px] text-[#64748b]">No approval actions recorded yet.</p>
            )}
          </div>
        </div>
      </div>

      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className={`bg-white rounded-[12px] border border-[#e2e8f0] w-full ${
              previewItem.drive_file_id ? 'max-w-[780px]' : 'max-w-[480px]'
            } p-6 space-y-4 shadow-xl`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[#0f172a]">Submission Preview</h3>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="text-[#64748b] hover:text-[#0f172a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-4 space-y-1.5 text-[13px]">
              <div className="font-semibold text-[#0f172a]">{previewItem.task_title || previewItem.criterion}</div>
              <div className="font-mono text-[12px] text-[#4b00fb]">{previewItem.file_name}</div>
              <div className="text-[12px] text-[#475569]">
                {previewItem.uploaded_by_name} · {previewItem.department}
              </div>
            </div>
            {previewItem.drive_file_id ? (
              <div className="rounded-[8px] border border-[#e2e8f0] overflow-hidden bg-[#f8fafc]">
                <iframe
                  title={previewItem.file_name}
                  src={`https://drive.google.com/file/d/${previewItem.drive_file_id}/preview`}
                  className="w-full h-[420px] border-0"
                  allow="autoplay"
                />
              </div>
            ) : (
              <div className="rounded-[8px] border border-[#fed7aa] bg-[#fff7ed] p-3 text-[12px] text-[#9a3412]">
                No Google Drive file link is attached to this submission.
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-[8px] border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
              >
                Close
              </button>
              {previewItem.web_view_link && (
                <button
                  type="button"
                  onClick={() => {
                    window.open(previewItem.web_view_link, '_blank', 'noopener,noreferrer');
                  }}
                  className="rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
                >
                  Open in Google Drive
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {rejectItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-[12px] border border-[#e2e8f0] w-full max-w-[440px] p-6 space-y-4 shadow-xl">
            <h3 className="text-[16px] font-semibold text-[#0f172a]">
              Return Submission to Faculty
            </h3>
            <p className="text-[13px] text-[#475569]">
              Provide a clear reason for returning{' '}
              <span className="font-mono text-[#0f172a]">{rejectItem.file_name}</span>.
            </p>
            <form onSubmit={handleConfirmReject} className="space-y-3">
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g., Missing HOD signature or annexure..."
                className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectItem(null)}
                  className="rounded-[8px] border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-[8px] bg-[#dc2626] hover:bg-[#b91c1c] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
                >
                  Return to Faculty
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
