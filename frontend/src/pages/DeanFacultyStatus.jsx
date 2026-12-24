import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import { DEMO_FACULTY_COMPLIANCE } from '../data/deanDemoData';
import { buildDeanNavItems, DEAN_ROUTE_MAP } from '../utils/deanNav';

export default function DeanFacultyStatus() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [awaitingReview, setAwaitingReview] = useState(0);
  const [loading, setLoading] = useState(true);
  const [department, setDepartment] = useState('ALL');

  useEffect(() => {
    if (user?.isDemo) {
      setItems(DEMO_FACULTY_COMPLIANCE);
      setAwaitingReview(3);
      setLoading(false);
      return;
    }
    let mounted = true;
    api
      .get('/dean/faculty-status/')
      .then((res) => {
        if (!mounted) return;
        setItems(res.data?.items || []);
        setAwaitingReview(res.data?.awaiting_dean_review ?? 0);
      })
      .catch(() => {
        if (mounted) setItems([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [user?.isDemo]);

  const departments = useMemo(
    () => Array.from(new Set(items.map((f) => f.department))).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    if (department === 'ALL') return items;
    return items.filter((f) => f.department === department);
  }, [items, department]);

  return (
    <PortalLayout
      title="Faculty & Staff Status"
      workspaceLabel="Dean Oversight"
      navItems={buildDeanNavItems(awaitingReview)}
      activeKey="faculty-status"
      onSelectNav={(key) => navigate(DEAN_ROUTE_MAP[key])}
      brandBgClass="bg-[#16a6a0]"
      avatarClass="bg-[#16a6a0] text-white"
    >
      <div className="max-w-[1200px] mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold text-[#0f172a]">
              Department-Wide Faculty Compliance
            </h2>
            <p className="text-[13px] text-[#64748b] mt-0.5">
              Track individual faculty &amp; staff audit submissions, pending
              approvals, and completion percentages.
            </p>
          </div>
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 py-2 text-[13px] font-medium text-[#0f172a] focus:border-[#4b00fb] focus:outline-none self-start sm:self-auto cursor-pointer"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                <tr>
                  <th className="py-3.5 px-4">FACULTY / STAFF MEMBER</th>
                  <th className="py-3.5 px-4">DEPARTMENT</th>
                  <th className="py-3.5 px-4 text-center">ASSIGNED</th>
                  <th className="py-3.5 px-4 text-center">DOUBLE APPROVED</th>
                  <th className="py-3.5 px-4 text-center">UNDER REVIEW</th>
                  <th className="py-3.5 px-4 text-center">OVERDUE / REJECTED</th>
                  <th className="py-3.5 px-4">COMPLETION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {loading && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#64748b]">
                      Loading faculty compliance status...
                    </td>
                  </tr>
                )}
                {!loading && !filtered.length && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#64748b]">
                      No faculty records found.
                    </td>
                  </tr>
                )}
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-[#f8fafc]/70">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#0f172a]">
                        {row.name}
                      </div>
                      <div className="font-mono-code text-[11px] text-[#64748b]">
                        {row.login_id}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#475569]">
                      {row.department}
                    </td>
                    <td className="py-3.5 px-4 text-center font-medium text-[#0f172a]">
                      {row.assigned}
                    </td>
                    <td className="py-3.5 px-4 text-center font-semibold text-[#16a34a]">
                      {row.double_approved}
                    </td>
                    <td className="py-3.5 px-4 text-center font-semibold text-[#2563eb]">
                      {row.under_review}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-center font-semibold ${
                        row.overdue_rejected > 0
                          ? 'text-[#dc2626]'
                          : 'text-[#64748b]'
                      }`}
                    >
                      {row.overdue_rejected}
                    </td>
                    <td className="py-3.5 px-4 min-w-[180px]">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-[#f1f5f9] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              row.completion >= 85
                                ? 'bg-[#16a34a]'
                                : row.completion >= 70
                                  ? 'bg-[#2563eb]'
                                  : row.completion >= 55
                                    ? 'bg-[#ea580c]'
                                    : 'bg-[#dc2626]'
                            }`}
                            style={{ width: `${row.completion}%` }}
                          />
                        </div>
                        <span className="text-[12px] font-semibold text-[#0f172a] w-9 text-right">
                          {row.completion}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
