import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Eye, FolderOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { buildStaffNavItems, STAFF_ROUTE_MAP } from '../utils/staffNav';

export default function StaffCompletedTasks() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    api
      .get('/staff/tasks/')
      .then((res) => {
        const all = res.data || [];
        setTotalCount(all.length);
        setTasks(all.filter((t) => t.status === 'COMPLETED'));
      })
      .catch(() => setTasks([]));
  }, []);

  const pct = totalCount ? Math.round((tasks.length / totalCount) * 100) : 0;

  return (
    <PortalLayout
      title="Completed Tasks"
      workspaceLabel="Faculty Workspace"
      navItems={buildStaffNavItems({}, 'completed')}
      activeKey="completed"
      onSelectNav={(key) => navigate(STAFF_ROUTE_MAP[key])}
    >
      <div className="max-w-[1200px] mx-auto space-y-5">
        {/* Summary Card */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-[10px] bg-[#dcfce7] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-[#16a34a]" />
            </div>
            <div>
              <div className="text-[12px] text-[#64748b]">Total Completed Tasks</div>
              <div className="text-[20px] font-bold text-[#0f172a]">
                {tasks.length} of {totalCount} Tasks Completed ({pct}%)
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/staff/repository')}
            className="inline-flex items-center gap-2 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-4 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer self-start sm:self-auto"
          >
            <FolderOpen className="w-4 h-4 text-[#475569]" />
            <span>Open Document Repository</span>
          </button>
        </div>

        {/* Completed Tasks Table */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#64748b]">
                <tr>
                  <th className="py-3.5 px-4">Task ID</th>
                  <th className="py-3.5 px-4">Task Name</th>
                  <th className="py-3.5 px-4">NAAC Criterion</th>
                  <th className="py-3.5 px-4">Submitted Document</th>
                  <th className="py-3.5 px-4">Submission Date</th>
                  <th className="py-3.5 px-4">Completion Status</th>
                  <th className="py-3.5 px-4 text-right">View / Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {tasks.map((task) => {
                  const doc = task.documents?.[0];
                  return (
                    <tr key={task.id} className="hover:bg-[#f8fafc]/70">
                      <td className="py-3.5 px-4 font-mono-code text-[12px] text-[#64748b] whitespace-nowrap">
                        {task.task_code}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#0f172a]">
                        {task.title}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                        {task.criterion.split('·')[0].trim()}
                      </td>
                      <td className="py-3.5 px-4 text-[#2563eb] font-medium">
                        {doc?.file_name || 'Submitted_Evidence.pdf'}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                        {doc?.uploaded_at || task.due_date}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-block rounded-full bg-[#dcfce7] text-[#15803d] px-2.5 py-0.5 text-[11px] font-semibold">
                          Completed
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/staff/tasks/${task.task_code}`)}
                            className="p-1.5 text-[#4b00fb] hover:bg-[#ede9fe] rounded-md cursor-pointer"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            className="p-1.5 text-[#475569] hover:bg-[#f1f5f9] rounded-md cursor-pointer"
                            title="Download"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
