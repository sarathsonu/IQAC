import { useEffect, useState } from 'react';
import { ArrowLeft, CheckSquare } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

const STATUS_BADGE = {
  'On Track': 'bg-[#dcfce7] text-[#14532d]',
  'In Progress': 'bg-[#dbeafe] text-[#1e3a8a]',
  Pending: 'bg-[#ffedd5] text-[#7c2d12]',
  'Attention Needed': 'bg-[#fee2e2] text-[#7f1d1d]',
};

const BAR_COLOR = {
  'On Track': 'bg-[#16a34a]',
  'In Progress': 'bg-[#2563eb]',
  Pending: 'bg-[#ea580c]',
  'Attention Needed': 'bg-[#dc2626]',
};

export default function CoordinatorCriterionProgress() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [criteriaList, setCriteriaList] = useState([]);

  useEffect(() => {
    api
      .get('/coordinator/criteria/')
      .then((res) => setCriteriaList(res.data || []))
      .catch(() => setCriteriaList([]));
  }, []);

  const activeCriterion =
    criteriaList.find((c) => c.code === code) ||
    criteriaList.find((c) => c.code === 'CR-III') ||
    criteriaList[0];

  const navItems = buildCoordinatorNavItems(0);

  return (
    <PortalLayout
      title="Criterion-Wise Progress"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="criteria"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/coordinator/criteria')}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3 py-1.5 text-[12px] font-medium text-[#0f172a] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Criteria</span>
          </button>

          {activeCriterion && (
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/coordinator/assign?criterion=${encodeURIComponent(
                    activeCriterion.short_label
                  )}`
                )
              }
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[12px] font-medium text-white cursor-pointer"
            >
              <CheckSquare className="w-4 h-4" />
              <span>Assign Criterion Task</span>
            </button>
          )}
        </div>

        {/* Criterion Selector Tabs */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-2.5 flex flex-wrap gap-2">
          {criteriaList.map((c) => {
            const isActive = c.code === activeCriterion?.code;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => navigate(`/coordinator/criteria/${c.code}`)}
                className={`px-3 py-2 rounded-[8px] text-[12px] font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-[#4b00fb] text-white'
                    : 'text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0f172a]'
                }`}
              >
                {c.short_label} ({c.pct}%)
              </button>
            );
          })}
        </div>

        {activeCriterion && (
          <>
            <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 flex flex-wrap items-center justify-between gap-4 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
              <div>
                <div className="text-[12px] font-medium text-[#4b00fb] uppercase tracking-wide">
                  {activeCriterion.short_label} · Weightage: {activeCriterion.weightage_points} POINTS
                </div>
                <h2 className="text-[18px] font-semibold text-[#0f172a] mt-0.5">
                  {activeCriterion.name}
                </h2>
                <p className="text-[12px] text-[#475569] mt-1">
                  {activeCriterion.completed} of {activeCriterion.total} Key Indicator deliverables
                  completed · {activeCriterion.sub_criteria?.length || 0} sub-criteria
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-48 h-3 rounded-full bg-[#f1f5f9] overflow-hidden">
                  <div
                    className="h-full bg-[#ea580c]"
                    style={{ width: `${activeCriterion.pct}%` }}
                  />
                </div>
                <span className="text-[16px] font-semibold text-[#0f172a]">
                  {activeCriterion.pct}%
                </span>
              </div>
            </div>

            <div className="bg-white border border-[#e2e8f0] rounded-[12px] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#475569]">
                      <th className="py-3.5 px-4">Key Indicator</th>
                      <th className="py-3.5 px-4">Sub-Criterion Description</th>
                      <th className="py-3.5 px-4">Lead Department</th>
                      <th className="py-3.5 px-4">Completed / Total</th>
                      <th className="py-3.5 px-4">Progress</th>
                      <th className="py-3.5 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0] text-[13px]">
                    {(activeCriterion.sub_criteria || []).map((sub) => (
                      <tr key={sub.id} className="hover:bg-[#f8fafc]/70">
                        <td className="py-4 px-4 font-mono text-[12px] font-medium text-[#4b00fb] whitespace-nowrap">
                          {sub.code}
                        </td>
                        <td className="py-4 px-4 font-medium text-[#0f172a]">{sub.title}</td>
                        <td className="py-4 px-4 text-[12px] text-[#475569] whitespace-nowrap">
                          {sub.lead_department || '—'}
                        </td>
                        <td className="py-4 px-4 text-[12px] text-[#0f172a] whitespace-nowrap">
                          {sub.completed_count} / {sub.target_count}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="w-28 h-2 rounded-full bg-[#f1f5f9] overflow-hidden">
                            <div
                              className={`h-full ${BAR_COLOR[sub.status] || 'bg-[#2563eb]'}`}
                              style={{ width: `${sub.pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${
                              STATUS_BADGE[sub.status] || 'bg-[#f1f5f9] text-[#475569]'
                            }`}
                          >
                            {sub.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {(activeCriterion.sub_criteria || []).length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[13px] text-[#64748b]">
                          No sub-criteria added under {activeCriterion.short_label} yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </PortalLayout>
  );
}
