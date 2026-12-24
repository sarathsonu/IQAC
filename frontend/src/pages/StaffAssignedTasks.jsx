import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { buildStaffNavItems, STAFF_ROUTE_MAP } from '../utils/staffNav';

const PRIORITY_STYLE = {
  LOW: 'text-[#64748b]',
  MEDIUM: 'text-[#0f172a]',
  HIGH: 'text-[#9a3412] font-medium',
  URGENT: 'text-[#dc2626] font-semibold',
};

const PRIORITY_LABEL = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

const STATUS_STYLE = {
  COMPLETED: 'bg-[#dcfce7] text-[#15803d]',
  PENDING: 'bg-[#ffedd5] text-[#c2410c]',
  OVERDUE: 'bg-[#fee2e2] text-[#dc2626]',
  IN_PROGRESS: 'bg-[#dbeafe] text-[#1d4ed8]',
  NOT_STARTED: 'bg-[#f1f5f9] text-[#475569]',
};

const STATUS_LABEL = {
  COMPLETED: 'Completed',
  PENDING: 'Pending',
  OVERDUE: 'Overdue',
  IN_PROGRESS: 'In Progress',
  NOT_STARTED: 'Not Started',
};

export default function StaffAssignedTasks() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('DEADLINE');

  useEffect(() => {
    api
      .get('/staff/tasks/')
      .then((res) => setTasks(res.data || []))
      .catch(() => setTasks([]));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tasks.filter((t) => {
      const matchesSearch =
        !q ||
        t.task_code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.criterion.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });

    if (sortBy === 'PRIORITY') {
      const order = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
      return [...list].sort(
        (a, b) => (order[a.priority] ?? 9) - (order[b.priority] ?? 9)
      );
    }
    if (sortBy === 'STATUS') {
      const order = {
        PENDING: 0,
        OVERDUE: 1,
        IN_PROGRESS: 2,
        NOT_STARTED: 3,
        COMPLETED: 4,
      };
      return [...list].sort(
        (a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9)
      );
    }
    if (sortBy === 'ASSIGNED_DATE') {
      return [...list].sort(
        (a, b) => new Date(b.assigned_date) - new Date(a.assigned_date)
      );
    }
    return [...list].sort(
      (a, b) => new Date(a.due_date) - new Date(b.due_date)
    );
  }, [tasks, search, statusFilter, sortBy]);

  return (
    <PortalLayout
      title="My Assigned Tasks"
      workspaceLabel="Faculty Workspace"
      navItems={buildStaffNavItems({}, 'tasks')}
      activeKey="tasks"
      onSelectNav={(key) => navigate(STAFF_ROUTE_MAP[key])}
      unreadNotifications={4}
    >
      <div className="max-w-[1200px] mx-auto space-y-5">
        {/* Filter Bar */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks by ID, name, or criterion..."
              className="w-full rounded-[8px] border border-[#e2e8f0] bg-white pl-9 pr-3 py-2 text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#4b00fb] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="OVERDUE">Overdue</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="NOT_STARTED">Not Started</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
            >
              <option value="DEADLINE">Sort: Deadline (Earliest)</option>
              <option value="ASSIGNED_DATE">Sort: Assigned Date</option>
              <option value="PRIORITY">Sort: Priority (Urgent)</option>
              <option value="STATUS">Sort: Status (Pending)</option>
            </select>
          </div>
        </div>

        {/* Tasks Table */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#64748b]">
                <tr>
                  <th className="py-3.5 px-4">Task ID</th>
                  <th className="py-3.5 px-4">Task Name</th>
                  <th className="py-3.5 px-4">NAAC Criterion</th>
                  <th className="py-3.5 px-4">Description</th>
                  <th className="py-3.5 px-4">Assigned</th>
                  <th className="py-3.5 px-4">Due Date</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {filtered.map((task) => (
                  <tr key={task.id} className="hover:bg-[#f8fafc]/70">
                    <td className="py-3.5 px-4 font-mono-code text-[12px] text-[#64748b] whitespace-nowrap">
                      {task.task_code}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#0f172a] min-w-[180px]">
                      {task.title}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                      {task.criterion.split('·')[0].trim()}
                    </td>
                    <td className="py-3.5 px-4 text-[#64748b] max-w-[240px]">
                      <div className="line-clamp-2">{task.description}</div>
                    </td>
                    <td className="py-3.5 px-4 text-[#64748b] whitespace-nowrap">
                      {task.assigned_date}
                    </td>
                    <td
                      className={`py-3.5 px-4 whitespace-nowrap ${
                        task.status === 'OVERDUE'
                          ? 'text-[#dc2626] font-semibold'
                          : 'text-[#475569]'
                      }`}
                    >
                      {task.due_date}
                    </td>
                    <td className={`py-3.5 px-4 whitespace-nowrap ${PRIORITY_STYLE[task.priority] || ''}`}>
                      {PRIORITY_LABEL[task.priority] || task.priority}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          STATUS_STYLE[task.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {STATUS_LABEL[task.status] || task.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {task.status === 'COMPLETED' ? (
                        <button
                          type="button"
                          onClick={() => navigate(`/staff/tasks/${task.task_code}`)}
                          className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
                        >
                          View Details
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => navigate(`/staff/tasks/${task.task_code}`)}
                          className="rounded-[6px] bg-[#4b00fb] hover:bg-[#3f00d4] px-3 py-1.5 text-[12px] font-medium text-white cursor-pointer"
                        >
                          Upload Document
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-[#64748b]">
                      No tasks match your current filters.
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
