import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { DEPARTMENTS } from '../utils/coordinatorConstants';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

function getPctBadge(pct) {
  if (pct >= 85) return 'bg-[#dcfce7] text-[#14532d]';
  if (pct >= 70) return 'bg-[#dbeafe] text-[#1e3a8a]';
  return 'bg-[#ffedd5] text-[#7c2d12]';
}

export default function CoordinatorNaacCriteria() {
  const navigate = useNavigate();
  const [criteria, setCriteria] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedCode, setSelectedCode] = useState('CR-III');
  const [subId, setSubId] = useState('');
  const [subTitle, setSubTitle] = useState('');
  const [subDept, setSubDept] = useState('Computer Science');
  const [subTotal, setSubTotal] = useState(10);
  const [error, setError] = useState('');

  const loadCriteria = () => {
    api
      .get('/coordinator/criteria/')
      .then((res) => setCriteria(res.data || []))
      .catch(() => setCriteria([]));
  };

  useEffect(() => {
    loadCriteria();
  }, []);

  const handleAddSubCriterion = async (e) => {
    e.preventDefault();
    setError('');
    if (!subId.trim() || !subTitle.trim()) return;
    try {
      await api.post('/coordinator/criteria/sub/', {
        criterion_code: selectedCode,
        code: subId.trim(),
        title: subTitle.trim(),
        lead_department: subDept,
        target_count: Number(subTotal) || 10,
      });
      setSubId('');
      setSubTitle('');
      setShowModal(false);
      loadCriteria();
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to add sub-criterion.');
    }
  };

  const navItems = buildCoordinatorNavItems(0);

  return (
    <PortalLayout
      title="NAAC Criteria Management"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="criteria"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-[#64748b]">
            Manage all 7 NAAC Accreditation Criteria, weightages, and Key Indicators
          </p>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[12px] font-medium text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Sub-Criterion</span>
          </button>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#475569]">
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">NAAC Criterion</th>
                  <th className="py-3.5 px-4">Weightage</th>
                  <th className="py-3.5 px-4">Key Indicators</th>
                  <th className="py-3.5 px-4">Tasks (Done / Total)</th>
                  <th className="py-3.5 px-4">Completion</th>
                  <th className="py-3.5 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0] text-[13px]">
                {criteria.map((c) => (
                  <tr key={c.code} className="hover:bg-[#f8fafc]/70">
                    <td className="py-4 px-4 font-mono text-[12px] font-medium text-[#4b00fb] whitespace-nowrap">
                      {c.code}
                    </td>
                    <td className="py-4 px-4 font-medium text-[#0f172a]">{c.name}</td>
                    <td className="py-4 px-4 text-[12px] text-[#0f172a] whitespace-nowrap">
                      {c.weightage_points} pts
                    </td>
                    <td className="py-4 px-4 text-[12px] text-[#0f172a]">
                      {c.key_indicators}
                    </td>
                    <td className="py-4 px-4 text-[12px] text-[#0f172a] whitespace-nowrap">
                      {c.completed} / {c.total}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${getPctBadge(
                          c.pct
                        )}`}
                      >
                        {c.pct}%
                      </span>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => navigate(`/coordinator/criteria/${c.code}`)}
                        className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
                      >
                        View Indicators
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-[12px] border border-[#e2e8f0] w-full max-w-[460px] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[#0f172a]">
                Add NAAC Sub-Criterion
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-[#64748b] hover:text-[#0f172a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && (
              <div className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[12px] text-[#dc2626]">
                {error}
              </div>
            )}
            <form onSubmit={handleAddSubCriterion} className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Parent Criterion
                </label>
                <select
                  value={selectedCode}
                  onChange={(e) => setSelectedCode(e.target.value)}
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px]"
                >
                  {criteria.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} · {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                    Key Indicator Code
                  </label>
                  <input
                    type="text"
                    required
                    value={subId}
                    onChange={(e) => setSubId(e.target.value)}
                    placeholder="e.g., 3.6"
                    className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                    Target Deliverables
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={subTotal}
                    onChange={(e) => setSubTotal(e.target.value)}
                    className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Sub-Criterion Description
                </label>
                <input
                  type="text"
                  required
                  value={subTitle}
                  onChange={(e) => setSubTitle(e.target.value)}
                  placeholder="e.g., Consultancy & Corporate Training"
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#0f172a] mb-1">
                  Lead Department
                </label>
                <select
                  value={subDept}
                  onChange={(e) => setSubDept(e.target.value)}
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px]"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-[8px] border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
                >
                  Add Indicator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
