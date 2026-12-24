import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import { DEMO_REJECTED_DOCUMENTS } from '../data/deanDemoData';
import { buildDeanNavItems, DEAN_ROUTE_MAP } from '../utils/deanNav';

export default function DeanRejectedDocuments() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [awaitingReview, setAwaitingReview] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    if (user?.isDemo) {
      setItems(DEMO_REJECTED_DOCUMENTS);
      setAwaitingReview(3);
      setLoading(false);
      return;
    }
    let mounted = true;
    api
      .get('/dean/rejected-documents/')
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

  const deanCount = items.filter((d) => d.level === 'DEAN').length;
  const coordCount = items.filter((d) => d.level === 'COORDINATOR').length;

  const filtered = useMemo(() => {
    if (filter === 'ALL') return items;
    return items.filter((d) => d.level === filter);
  }, [items, filter]);

  return (
    <PortalLayout
      title="Rejected & Returned Documents"
      workspaceLabel="Dean Oversight"
      navItems={buildDeanNavItems(awaitingReview)}
      activeKey="rejected"
      onSelectNav={(key) => navigate(DEAN_ROUTE_MAP[key])}
      brandBgClass="bg-[#16a6a0]"
      avatarClass="bg-[#16a6a0] text-white"
    >
      <div className="max-w-[1200px] mx-auto space-y-5">
        <div className="space-y-3">
          <div>
            <h2 className="text-[18px] font-bold text-[#0f172a]">
              Submissions Requiring Correction
            </h2>
            <p className="text-[13px] text-[#64748b] mt-0.5">
              Documents rejected or returned for resubmission at Level 1
              (Coordinator) or Level 2 (Dean).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('ALL')}
              className={`rounded-[8px] px-4 py-2 text-[12px] font-semibold cursor-pointer ${
                filter === 'ALL'
                  ? 'bg-[#4b00fb] text-white'
                  : 'bg-white border border-[#e2e8f0] text-[#475569]'
              }`}
            >
              All ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('DEAN')}
              className={`rounded-[8px] px-4 py-2 text-[12px] font-semibold cursor-pointer ${
                filter === 'DEAN'
                  ? 'bg-[#4b00fb] text-white'
                  : 'bg-white border border-[#e2e8f0] text-[#475569]'
              }`}
            >
              Dean Rejected ({deanCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('COORDINATOR')}
              className={`rounded-[8px] px-4 py-2 text-[12px] font-semibold cursor-pointer ${
                filter === 'COORDINATOR'
                  ? 'bg-[#4b00fb] text-white'
                  : 'bg-white border border-[#e2e8f0] text-[#475569]'
              }`}
            >
              Coordinator Rejected ({coordCount})
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {loading && (
            <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-8 text-center text-[13px] text-[#64748b]">
              Loading rejected documents...
            </div>
          )}
          {!loading && !filtered.length && (
            <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-8 text-center text-[13px] text-[#64748b]">
              No rejected or returned documents found.
            </div>
          )}
          {filtered.map((item) => {
            const isDean = item.level === 'DEAN';
            return (
              <div
                key={item.id}
                className="bg-white border border-[#e2e8f0] rounded-[12px] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                  <span className="font-mono-code text-[12px] text-[#64748b]">
                    {item.doc_code}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 ${
                      isDean
                        ? 'bg-[#fee2e2] text-[#dc2626]'
                        : 'bg-[#ffedd5] text-[#c2410c]'
                    }`}
                  >
                    {item.level_badge}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 ${
                      item.status_tone === 'blue'
                        ? 'bg-[#dbeafe] text-[#1d4ed8]'
                        : 'bg-[#fef3c7] text-[#92400e]'
                    }`}
                  >
                    {item.status_badge}
                  </span>
                </div>

                <div>
                  <h3 className="text-[16px] font-bold text-[#0f172a]">
                    {item.title}
                  </h3>
                  <p className="text-[12px] text-[#64748b] mt-0.5">{item.meta}</p>
                </div>

                <div
                  className={`rounded-[8px] border p-3.5 text-[13px] ${
                    isDean
                      ? 'border-[#fecaca] bg-[#fef2f2]/70'
                      : 'border-[#fed7aa] bg-[#fff7ed]'
                  }`}
                >
                  <div
                    className={`text-[11px] font-semibold mb-0.5 ${
                      isDean ? 'text-[#b91c1c]' : 'text-[#c2410c]'
                    }`}
                  >
                    {item.comment_label}
                  </div>
                  <div className="text-[#0f172a]">{item.comment}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </PortalLayout>
  );
}
