import { useEffect, useState } from 'react';
import { ArrowLeft, CheckSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

function getBarColor(pct) {
  if (pct === 100) return 'bg-[#16a34a]';
  if (pct >= 85) return 'bg-[#16a6a0]';
  if (pct >= 80) return 'bg-[#2563eb]';
  if (pct >= 75) return 'bg-[#2864b4]';
  if (pct >= 60) return 'bg-[#ea580c]';
  return 'bg-[#dc2626]';
}

function getBadgeClass(pct) {
  if (pct === 100) return 'bg-[#dcfce7] text-[#14532d]';
  if (pct >= 85) return 'bg-[#b0fff9] text-[#003735]';
  if (pct >= 80) return 'bg-[#dbeafe] text-[#1e3a8a]';
  if (pct >= 70) return 'bg-[#ffedd5] text-[#7c2d12]';
  return 'bg-[#fee2e2] text-[#7f1d1d]';
}

export default function CoordinatorDepartmentProgress() {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    api
      .get('/coordinator/master/departments/')
      .then((res) => setDepartments(res.data || []))
      .catch(() => setDepartments([]));
  }, []);

  const navItems = buildCoordinatorNavItems(0);

  return (
    <PortalLayout
      title="Specialisation-wise Audit Progress"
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

          <button
            type="button"
            onClick={() =>
              navigate(
                `/coordinator/assign?dept=${encodeURIComponent(
                  departments[departments.length - 1]?.name || 'Commerce'
                )}`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[12px] font-medium text-white cursor-pointer"
          >
            <CheckSquare className="w-4 h-4" />
            <span>Assign to Department</span>
          </button>
        </div>

        {/* Department Comparison Bar Chart */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-4 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
          <h2 className="text-[14px] font-semibold text-[#0f172a]">
            Specialisation Completion Comparison
          </h2>
          {departments.length > 0 ? (
            <div className="space-y-3">
              {departments.map((dept) => (
                <div key={dept.name} className="flex items-center gap-4">
                  <div className="w-40 text-[12px] text-[#0f172a] shrink-0">
                    {dept.name}
                  </div>
                  <div className="flex-1 h-4 rounded-full bg-[#f1f5f9] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${getBarColor(dept.pct)}`}
                      style={{ width: `${dept.pct}%` }}
                    />
                  </div>
                  <div
                    className={`w-12 text-right text-[12px] font-medium ${
                      dept.pct < 50 ? 'text-[#dc2626]' : 'text-[#0f172a]'
                    }`}
                  >
                    {dept.pct}%
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-[#64748b] py-4">
              Department progress will appear once staff and tasks are created.
            </p>
          )}
        </div>

        {/* Department Breakdown Table */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#475569]">
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-4">Faculty Count</th>
                  <th className="py-3.5 px-4">Assigned Tasks</th>
                  <th className="py-3.5 px-4">Completed</th>
                  <th className="py-3.5 px-4">Pending</th>
                  <th className="py-3.5 px-4">Overdue</th>
                  <th className="py-3.5 px-4">Completion %</th>
                  <th className="py-3.5 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0] text-[13px]">
                {departments.map((dept) => (
                  <tr key={dept.name} className="hover:bg-[#f8fafc]/70">
                    <td className="py-4 px-4 font-medium text-[#0f172a]">{dept.name}</td>
                    <td className="py-4 px-4 text-[12px] text-[#0f172a]">
                      {dept.faculty_count}
                    </td>
                    <td className="py-4 px-4 text-[12px] text-[#0f172a]">
                      {dept.assigned}
                    </td>
                    <td className="py-4 px-4 text-[12px] font-medium text-[#14532d]">
                      {dept.completed}
                    </td>
                    <td className="py-4 px-4 text-[12px] text-[#7c2d12]">
                      {dept.pending}
                    </td>
                    <td
                      className={`py-4 px-4 text-[12px] font-medium ${
                        dept.overdue > 0 ? 'text-[#dc2626]' : 'text-[#0f172a]'
                      }`}
                    >
                      {dept.overdue}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${getBadgeClass(
                          dept.pct
                        )}`}
                      >
                        {dept.pct}%
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/coordinator/tasks?dept=${encodeURIComponent(dept.name)}`)
                        }
                        className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
                      >
                        View Tasks
                      </button>
                    </td>
                  </tr>
                ))}
                {departments.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[13px] text-[#64748b]">
                      No departments found.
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
