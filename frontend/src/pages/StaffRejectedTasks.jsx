import { useEffect, useState } from 'react';
import { AlertCircle, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { buildStaffNavItems, STAFF_ROUTE_MAP } from '../utils/staffNav';

function getLatestRejectedDoc(task) {
  const docs = task.documents || [];
  return docs.find((d) => d.approval_status === 'REJECTED') || null;
}

export default function StaffRejectedTasks() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/staff/tasks/?status=REJECTED')
      .then((res) => setTasks(res.data || []))
      .catch(() => setTasks([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PortalLayout
      title={`Rejected Tasks (${tasks.length})`}
      workspaceLabel="Faculty Workspace"
      navItems={buildStaffNavItems({ rejected: tasks.length || undefined }, 'rejected')}
      activeKey="rejected"
      onSelectNav={(key) => navigate(STAFF_ROUTE_MAP[key])}
    >
      <div className="max-w-[1200px] mx-auto space-y-4">
        <div className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 flex items-center gap-2.5 text-[13px] text-[#991b1b]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            Tasks listed here were returned by the IQAC Coordinator or Dean. Review the rejection
            reason and upload a corrected document.
          </span>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#64748b]">
                <tr>
                  <th className="py-3.5 px-4">Task Name</th>
                  <th className="py-3.5 px-4">File Name &amp; Info</th>
                  <th className="py-3.5 px-4">Upload Date</th>
                  <th className="py-3.5 px-4">Reason for Rejection</th>
                  <th className="py-3.5 px-4">Reviewed By</th>
                  <th className="py-3.5 px-4">Deadline</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {tasks.map((task) => {
                  const rejectedDoc = getLatestRejectedDoc(task);
                  const reason =
                    rejectedDoc?.dean_comment ||
                    rejectedDoc?.coordinator_comment ||
                    'Returned for corrections.';
                  const reviewer =
                    rejectedDoc?.dean_reviewed_by ||
                    rejectedDoc?.coordinator_reviewed_by ||
                    'IQAC Coordinator';
                  const reviewedDate = (
                    rejectedDoc?.dean_reviewed_at ||
                    rejectedDoc?.coordinator_reviewed_at ||
                    ''
                  ).slice(0, 10);
                  const uploadedDate = (rejectedDoc?.uploaded_at || '').slice(0, 10);

                  return (
                    <tr key={task.id} className="hover:bg-[#fef2f2]/40">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#0f172a]">{task.title}</div>
                        <div className="text-[12px] text-[#64748b]">
                          {task.task_code} · {task.criterion?.split('·')[0].trim()}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-[12px] text-[#0f172a]">
                          {rejectedDoc?.file_name || '—'}
                        </div>
                        {rejectedDoc && (
                          <div className="text-[11px] text-[#64748b] mt-0.5">
                            {rejectedDoc.file_format} · {rejectedDoc.file_size_label}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-[#475569]">
                        {uploadedDate || '—'}
                      </td>
                      <td className="py-3.5 px-4 max-w-[340px]">
                        <div className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[12px] text-[#7f1d1d]">
                          {reason}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-[12px] text-[#475569]">
                        <div className="font-medium text-[#0f172a]">{reviewer}</div>
                        {reviewedDate && <div className="text-[#64748b]">{reviewedDate}</div>}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-[#475569]">
                        {task.due_date}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(`/staff/tasks/${task.task_code}`)}
                          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#dc2626] hover:bg-[#b91c1c] px-3 py-1.5 text-[12px] font-medium text-white cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Resubmit</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {!loading && tasks.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#64748b]">
                      No rejected tasks. All your submissions are on track.
                    </td>
                  </tr>
                )}
                {loading && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#64748b]">
                      Loading rejected tasks...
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
