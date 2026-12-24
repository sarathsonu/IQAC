import { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { NAAC_CRITERIA_LIST } from '../utils/coordinatorConstants';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

const STATUS_BADGE = {
  PENDING: 'bg-[#ffedd5] text-[#7c2d12]',
  NOT_STARTED: 'bg-[#f1f5f9] text-[#475569]',
  OVERDUE: 'bg-[#fee2e2] text-[#7f1d1d]',
  COMPLETED: 'bg-[#dcfce7] text-[#14532d]',
  IN_PROGRESS: 'bg-[#dbeafe] text-[#1e3a8a]',
  DRAFT: 'bg-[#f1f5f9] text-[#475569]',
};

const STATUS_LABEL = {
  PENDING: 'Pending',
  NOT_STARTED: 'Not Started',
  OVERDUE: 'Overdue',
  COMPLETED: 'Completed',
  IN_PROGRESS: 'In Progress',
  DRAFT: 'Draft',
};

const PRIORITY_TEXT = {
  URGENT: 'text-[#dc2626]',
  HIGH: 'text-[#7c2d12]',
  MEDIUM: 'text-[#475569]',
  LOW: 'text-[#64748b]',
};

export default function CoordinatorAllTasks() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [facultyFilter, setFacultyFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState(searchParams.get('dept') || 'ALL');
  const [criterionFilter, setCriterionFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deadlineFilter, setDeadlineFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [viewTask, setViewTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    api
      .get('/coordinator/tasks/')
      .then((res) => setTasks(res.data || []))
      .catch(() => setTasks([]))
      .finally(() => setLoading(false));
  }, []);

  const facultyNames = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.assigned_to_name).filter(Boolean))).sort(),
    [tasks]
  );

  const departments = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.department).filter(Boolean))).sort(),
    [tasks]
  );

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (facultyFilter !== 'ALL' && t.assigned_to_name !== facultyFilter) return false;
      if (deptFilter !== 'ALL' && t.department !== deptFilter) return false;
      if (criterionFilter !== 'ALL' && !t.criterion?.includes(criterionFilter)) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (deadlineFilter && t.due_date !== deadlineFilter) return false;
      return true;
    });
  }, [tasks, facultyFilter, deptFilter, criterionFilter, statusFilter, deadlineFilter, priorityFilter]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/coordinator/tasks/${deleteTarget.task_code}/`);
      setTasks((prev) => prev.filter((t) => t.task_code !== deleteTarget.task_code));
    } finally {
      setDeleteTarget(null);
    }
  };

  const navItems = buildCoordinatorNavItems(0);

  return (
    <PortalLayout
      title={`All Assigned Tasks (${tasks.length} Total)`}
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="all-tasks"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-[#64748b]">
            Showing {filtered.length} of {tasks.length} institutional NAAC deliverables
          </p>
          <button
            type="button"
            onClick={() => navigate('/coordinator/assign')}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Assign New Task</span>
          </button>
        </div>

        {/* 6-Filter Bar */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
          <select
            aria-label="Filter by Faculty"
            value={facultyFilter}
            onChange={(e) => setFacultyFilter(e.target.value)}
            className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
          >
            <option value="ALL">All Faculty</option>
            {facultyNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by NAAC Criterion"
            value={criterionFilter}
            onChange={(e) => setCriterionFilter(e.target.value)}
            className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
          >
            <option value="ALL">All NAAC Criteria</option>
            {NAAC_CRITERIA_LIST.map((c) => (
              <option key={c.code} value={c.short}>
                {c.short}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="OVERDUE">Overdue</option>
            <option value="COMPLETED">Completed</option>
            <option value="DRAFT">Draft</option>
          </select>

          <input
            type="date"
            aria-label="Filter by Deadline"
            value={deadlineFilter}
            onChange={(e) => setDeadlineFilter(e.target.value)}
            className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
          />

          <select
            aria-label="Filter by Priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        {/* Tasks Table */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#475569]">
                  <th className="py-3.5 px-3">Task ID</th>
                  <th className="py-3.5 px-3">Task Name</th>
                  <th className="py-3.5 px-3">Faculty Name</th>
                  <th className="py-3.5 px-3">Department</th>
                  <th className="py-3.5 px-3">Criterion</th>
                  <th className="py-3.5 px-3">Deadline</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Priority</th>
                  <th className="py-3.5 px-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0] text-[13px]">
                {filtered.map((task) => (
                  <tr key={task.task_code} className="hover:bg-[#f8fafc]/70">
                    <td className="py-4 px-3 font-mono text-[12px] font-medium text-[#475569] whitespace-nowrap">
                      {task.task_code}
                    </td>
                    <td className="py-4 px-3 font-medium text-[#0f172a]">
                      {task.title}
                    </td>
                    <td className="py-4 px-3 text-[12px] text-[#0f172a] whitespace-nowrap">
                      {task.assigned_to_name}
                    </td>
                    <td className="py-4 px-3 text-[12px] text-[#475569] whitespace-nowrap">
                      {task.department}
                    </td>
                    <td className="py-4 px-3 text-[12px] text-[#475569] whitespace-nowrap">
                      {task.criterion}
                    </td>
                    <td
                      className={`py-4 px-3 text-[12px] whitespace-nowrap ${
                        task.status === 'OVERDUE'
                          ? 'text-[#dc2626] font-medium'
                          : 'text-[#475569]'
                      }`}
                    >
                      {task.due_date}
                    </td>
                    <td className="py-4 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${
                          STATUS_BADGE[task.status] || 'bg-[#f1f5f9] text-[#475569]'
                        }`}
                      >
                        {STATUS_LABEL[task.status] || task.status}
                      </span>
                    </td>
                    <td
                      className={`py-4 px-3 text-[12px] font-semibold whitespace-nowrap ${
                        PRIORITY_TEXT[task.priority] || 'text-[#475569]'
                      }`}
                    >
                      {task.priority}
                    </td>
                    <td className="py-4 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewTask(task)}
                          title="View Details"
                          className="p-1.5 rounded-[8px] text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0f172a] cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/coordinator/tasks/${task.task_code}/edit`)}
                          title="Edit / Delete Task"
                          className="p-1.5 rounded-[8px] text-[#4b00fb] hover:bg-[#ede9fe] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(task)}
                          title="Delete Task"
                          className="p-1.5 rounded-[8px] text-[#dc2626] hover:bg-[#fee2e2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-[13px] text-[#64748b]">
                      No assigned tasks found. Click &ldquo;Assign New Task&rdquo; to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {viewTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-[12px] border border-[#e2e8f0] w-full max-w-[540px] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[12px] font-medium px-2.5 py-1 rounded-[6px] bg-[#f1f5f9] text-[#475569]">
                {viewTask.task_code}
              </span>
              <button
                type="button"
                onClick={() => setViewTask(null)}
                className="text-[#64748b] hover:text-[#0f172a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <h3 className="text-[16px] font-semibold text-[#0f172a]">{viewTask.title}</h3>
              <p className="text-[13px] text-[#475569] mt-1">{viewTask.description}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-[12px] bg-[#f8fafc] border border-[#e2e8f0] rounded-[8px] p-3.5">
              <div>
                <span className="text-[#64748b]">Faculty:</span>{' '}
                <span className="font-medium text-[#0f172a]">{viewTask.assigned_to_name}</span>
              </div>
              <div>
                <span className="text-[#64748b]">Department:</span>{' '}
                <span className="font-medium text-[#0f172a]">{viewTask.department}</span>
              </div>
              <div>
                <span className="text-[#64748b]">Criterion:</span>{' '}
                <span className="font-medium text-[#0f172a]">
                  {viewTask.criterion} {viewTask.sub_criterion ? `· ${viewTask.sub_criterion}` : ''}
                </span>
              </div>
              <div>
                <span className="text-[#64748b]">Deadline:</span>{' '}
                <span className="font-medium text-[#0f172a]">{viewTask.due_date}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setViewTask(null)}
                className="rounded-[8px] border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const code = viewTask.task_code;
                  setViewTask(null);
                  navigate(`/coordinator/tasks/${code}/edit`);
                }}
                className="rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
              >
                Edit Task
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-[12px] border border-[#e2e8f0] w-full max-w-[420px] p-6 space-y-4 shadow-xl">
            <h3 className="text-[16px] font-semibold text-[#0f172a]">
              Delete Assigned Task?
            </h3>
            <p className="text-[13px] text-[#475569]">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-[#0f172a]">{deleteTarget.task_code}</span> (
              {deleteTarget.title})?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-[8px] border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-[8px] bg-[#dc2626] hover:bg-[#b91c1c] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
              >
                Delete Task
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
