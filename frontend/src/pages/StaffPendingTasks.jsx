import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { buildStaffNavItems, STAFF_ROUTE_MAP } from '../utils/staffNav';

const STATUS_BADGE = {
  OVERDUE: 'bg-[#fee2e2] text-[#dc2626]',
  PENDING: 'bg-[#ffedd5] text-[#c2410c]',
  IN_PROGRESS: 'bg-[#dbeafe] text-[#1d4ed8]',
  NOT_STARTED: 'bg-[#f1f5f9] text-[#475569]',
};

const STATUS_LABEL = {
  OVERDUE: 'Overdue',
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  NOT_STARTED: 'Not Started',
};

export default function StaffPendingTasks() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    api
      .get('/staff/tasks/?status=INCOMPLETE')
      .then((res) => setTasks(res.data || []))
      .catch(() => setTasks([]));
  }, []);

  return (
    <PortalLayout
      title={`Pending Tasks (${tasks.length} Incomplete)`}
      workspaceLabel="Faculty Workspace"
      navItems={buildStaffNavItems({}, 'pending')}
      activeKey="pending"
      onSelectNav={(key) => navigate(STAFF_ROUTE_MAP[key])}
    >
      <div className="max-w-[1200px] mx-auto">
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#64748b]">
                <tr>
                  <th className="py-3.5 px-4">Task Name</th>
                  <th className="py-3.5 px-4">Deadline</th>
                  <th className="py-3.5 px-4">Days Remaining</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {tasks.map((task) => {
                  const isOverdue = task.status === 'OVERDUE';
                  return (
                    <tr
                      key={task.id}
                      className={
                        isOverdue
                          ? 'bg-[#fef2f2]/70'
                          : task.status === 'PENDING'
                            ? 'bg-[#fffbeb]/50'
                            : ''
                      }
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#0f172a]">
                          {task.title}
                        </div>
                        <div className="text-[12px] text-[#64748b]">
                          {task.task_code} · {task.criterion.split('·')[0].trim()}
                        </div>
                      </td>
                      <td
                        className={`py-3.5 px-4 whitespace-nowrap ${
                          isOverdue
                            ? 'text-[#dc2626] font-semibold'
                            : 'text-[#475569]'
                        }`}
                      >
                        {task.due_date}
                      </td>
                      <td
                        className={`py-3.5 px-4 whitespace-nowrap font-medium ${
                          isOverdue ? 'text-[#dc2626]' : 'text-[#475569]'
                        }`}
                      >
                        {task.days_label || 'Upcoming'}
                      </td>
                      <td
                        className={`py-3.5 px-4 whitespace-nowrap capitalize font-medium ${
                          task.priority === 'URGENT'
                            ? 'text-[#dc2626]'
                            : task.priority === 'HIGH'
                              ? 'text-[#9a3412]'
                              : 'text-[#475569]'
                        }`}
                      >
                        {task.priority?.toLowerCase()}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            STATUS_BADGE[task.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {STATUS_LABEL[task.status] || task.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(`/staff/tasks/${task.task_code}`)}
                          className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-[12px] font-medium text-white cursor-pointer ${
                            isOverdue
                              ? 'bg-[#dc2626] hover:bg-[#b91c1c]'
                              : 'bg-[#4b00fb] hover:bg-[#3f00d4]'
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Now</span>
                        </button>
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
