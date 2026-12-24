import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bell, CheckSquare } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

const STATUS_BADGE = {
  PENDING: 'bg-[#ffedd5] text-[#7c2d12]',
  OVERDUE: 'bg-[#fee2e2] text-[#7f1d1d]',
  COMPLETED: 'bg-[#dcfce7] text-[#14532d]',
  IN_PROGRESS: 'bg-[#dbeafe] text-[#1e3a8a]',
  DRAFT: 'bg-[#f1f5f9] text-[#475569]',
};

const STATUS_LABEL = {
  PENDING: 'Pending',
  OVERDUE: 'Overdue',
  COMPLETED: 'Completed',
  IN_PROGRESS: 'In Progress',
  DRAFT: 'Draft',
};

export default function CoordinatorFacultyProgress() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [reminderMsg, setReminderMsg] = useState('');

  useEffect(() => {
    api
      .get(`/coordinator/master/faculty/${id}/`)
      .then((res) => setData(res.data))
      .catch(() => setData(null));
  }, [id]);

  const member = data?.faculty;
  const kpis = data?.kpis || { assigned: 0, completed: 0, pending: 0, overdue: 0, pct: 0 };

  const filteredTasks = useMemo(() => {
    const tasks = data?.tasks || [];
    return tasks.filter((t) => statusFilter === 'ALL' || t.status === statusFilter);
  }, [data?.tasks, statusFilter]);

  const initials = (member?.full_name || 'F')
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const handleSendReminder = async () => {
    try {
      const res = await api.post(`/coordinator/master/faculty/${id}/`);
      setReminderMsg(res.data?.detail || `Reminder sent to ${member?.full_name}.`);
      setTimeout(() => setReminderMsg(''), 3000);
    } catch {
      setReminderMsg('Unable to send reminder.');
    }
  };

  const navItems = buildCoordinatorNavItems(0);

  return (
    <PortalLayout
      title="Individual Faculty Progress"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="master"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/coordinator/master')}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3 py-1.5 text-[12px] font-medium text-[#0f172a] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Master Dashboard</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleSendReminder}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3.5 py-2 text-[12px] font-medium text-[#0f172a] cursor-pointer"
            >
              <Bell className="w-4 h-4 text-[#475569]" />
              <span>Send Reminder</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/coordinator/assign')}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[12px] font-medium text-white cursor-pointer"
            >
              <CheckSquare className="w-4 h-4" />
              <span>Assign Task</span>
            </button>
          </div>
        </div>

        {reminderMsg && (
          <div className="rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-2.5 text-[13px] text-[#14532d]">
            {reminderMsg}
          </div>
        )}

        {/* Faculty Profile & Completion Banner */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex flex-wrap items-center justify-between gap-4 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-[#ede9fe] flex items-center justify-center text-[18px] font-semibold text-[#2c009e] shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[18px] font-semibold text-[#0f172a]">
                  {member?.full_name || 'Loading...'}
                </h2>
                {member?.employee_id && (
                  <span className="rounded-[8px] bg-[#f1f5f9] px-2 py-0.5 font-mono text-[12px] font-medium text-[#475569]">
                    {member.employee_id}
                  </span>
                )}
              </div>
              <p className="text-[13px] text-[#475569] mt-0.5">
                {member?.designation} · Department of {member?.department} · {member?.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-[12px] font-medium text-[#475569]">
                Overall Completion
              </div>
              <div className="text-[16px] font-semibold text-[#4b00fb]">
                {kpis.completed} / {kpis.assigned} Tasks ({kpis.pct}%)
              </div>
            </div>
            <div className="w-40 h-3 rounded-full bg-[#f1f5f9] overflow-hidden">
              <div className="h-full bg-[#4b00fb]" style={{ width: `${kpis.pct}%` }} />
            </div>
          </div>
        </div>

        {/* 4 KPI Mini Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">Assigned Tasks</div>
            <div className="text-[20px] font-semibold text-[#0f172a]">{kpis.assigned}</div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">Completed</div>
            <div className="text-[20px] font-semibold text-[#14532d]">{kpis.completed}</div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">Pending</div>
            <div className="text-[20px] font-semibold text-[#7c2d12]">{kpis.pending}</div>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 space-y-1 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <div className="text-[12px] font-medium text-[#475569]">Overdue</div>
            <div className="text-[20px] font-semibold text-[#dc2626]">{kpis.overdue}</div>
          </div>
        </div>

        {/* Assigned Audit Deliverables Table */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] overflow-hidden">
          <div className="p-4 border-b border-[#e2e8f0] flex items-center justify-between gap-3">
            <h2 className="text-[14px] font-semibold text-[#0f172a]">
              Assigned Audit Deliverables
            </h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-[12px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="OVERDUE">Overdue</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#475569]">
                  <th className="py-3.5 px-4">Task ID</th>
                  <th className="py-3.5 px-4">Task Title</th>
                  <th className="py-3.5 px-4">NAAC Criterion</th>
                  <th className="py-3.5 px-4">Deadline</th>
                  <th className="py-3.5 px-4">Submitted Document</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0] text-[13px]">
                {filteredTasks.map((t) => {
                  const firstDoc = t.documents?.[0];
                  return (
                    <tr key={t.task_code} className="hover:bg-[#f8fafc]/70">
                      <td className="py-4 px-4 font-mono text-[12px] font-medium text-[#475569] whitespace-nowrap">
                        {t.task_code}
                      </td>
                      <td className="py-4 px-4 font-medium text-[#0f172a]">{t.title}</td>
                      <td className="py-4 px-4 text-[12px] text-[#475569] whitespace-nowrap">
                        {t.criterion}
                        {t.sub_criterion ? ` · ${t.sub_criterion}` : ''}
                      </td>
                      <td
                        className={`py-4 px-4 text-[12px] whitespace-nowrap ${
                          t.status === 'OVERDUE'
                            ? 'text-[#dc2626] font-medium'
                            : 'text-[#475569]'
                        }`}
                      >
                        {t.due_date}
                      </td>
                      <td className="py-4 px-4 text-[12px]">
                        {firstDoc ? (
                          <span className="text-[#003735] font-medium">
                            {firstDoc.file_name}
                          </span>
                        ) : (
                          <span className="text-[#475569]">— Not uploaded —</span>
                        )}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${
                            STATUS_BADGE[t.status] || 'bg-[#f1f5f9] text-[#475569]'
                          }`}
                        >
                          {STATUS_LABEL[t.status] || t.status}
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        {firstDoc ? (
                          <button
                            type="button"
                            onClick={() => navigate('/coordinator/repository')}
                            className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
                          >
                            View Doc
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate(`/coordinator/tasks/${t.task_code}/edit`)}
                            className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
                          >
                            Edit / Reassign
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredTasks.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[13px] text-[#64748b]">
                      No tasks found for this faculty member.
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
