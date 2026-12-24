import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import { DEMO_APPROVED_DOCUMENTS } from '../data/deanDemoData';
import { buildDeanNavItems, DEAN_ROUTE_MAP } from '../utils/deanNav';

export default function DeanApprovedDocuments() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [totalTasks, setTotalTasks] = useState(0);
  const [awaitingReview, setAwaitingReview] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('ALL');
  const [criterion, setCriterion] = useState('ALL');
  const [selectedDoc, setSelectedDoc] = useState(null);

  useEffect(() => {
    if (user?.isDemo) {
      setItems(DEMO_APPROVED_DOCUMENTS);
      setTotalTasks(320);
      setAwaitingReview(3);
      setLoading(false);
      return;
    }
    let mounted = true;
    api
      .get('/dean/approved-documents/')
      .then((res) => {
        if (!mounted) return;
        setItems(res.data?.items || []);
        setTotalTasks(res.data?.total_tasks ?? 0);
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
    () => Array.from(new Set(items.map((d) => d.department))).sort(),
    [items]
  );

  const criteriaOptions = useMemo(
    () => Array.from(new Set(items.map((d) => d.criterion).filter(Boolean))).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((doc) => {
      const matchesSearch =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.faculty.toLowerCase().includes(q) ||
        doc.doc_code.toLowerCase().includes(q);
      const matchesDept = department === 'ALL' || doc.department === department;
      const matchesCrit = criterion === 'ALL' || doc.criterion === criterion;
      return matchesSearch && matchesDept && matchesCrit;
    });
  }, [items, search, department, criterion]);

  const approvedCount = user?.isDemo ? 218 : items.length;

  return (
    <PortalLayout
      title="Approved Documents"
      workspaceLabel="Dean Oversight"
      navItems={buildDeanNavItems()}
      activeKey="approved"
      onSelectNav={(key) => navigate(DEAN_ROUTE_MAP[key])}
      brandBgClass="bg-[#16a6a0]"
      avatarClass="bg-[#16a6a0] text-white"
    >
      <div className="max-w-[1200px] mx-auto space-y-5">
        {/* Header Row */}
        <div>
          <h2 className="text-[18px] font-bold text-[#0f172a]">
            Double-Approved NAAC Repository
          </h2>
          <p className="text-[13px] text-[#64748b] mt-0.5">
            Verified submissions signed off by both the Audit Coordinator and
            the Dean ({approvedCount} of {totalTasks} tasks).
          </p>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search document title, faculty, or ID..."
              className="w-full rounded-[8px] border border-[#e2e8f0] bg-white pl-9 pr-3 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
            />
          </div>
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={criterion}
            onChange={(e) => setCriterion(e.target.value)}
            className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] focus:border-[#4b00fb] focus:outline-none"
          >
            <option value="ALL">All NAAC Criteria</option>
            {criteriaOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <span className="text-[12px] text-[#64748b] whitespace-nowrap">
            Showing {filtered.length} of {approvedCount} records
          </span>
        </div>

        {/* Table */}
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                <tr>
                  <th className="py-3.5 px-4">DOC ID</th>
                  <th className="py-3.5 px-4">DOCUMENT &amp; CRITERION</th>
                  <th className="py-3.5 px-4">FACULTY &amp; DEPARTMENT</th>
                  <th className="py-3.5 px-4">COORDINATOR SIGN-OFF</th>
                  <th className="py-3.5 px-4">DEAN SIGN-OFF</th>
                  <th className="py-3.5 px-4">STATUS</th>
                  <th className="py-3.5 px-4 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {loading && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#64748b]">
                      Loading approved documents...
                    </td>
                  </tr>
                )}
                {!loading && !filtered.length && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#64748b]">
                      No double-approved documents match your filters.
                    </td>
                  </tr>
                )}
                {filtered.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[#f8fafc]/70">
                    <td className="py-3.5 px-4 font-mono-code text-[12px] text-[#64748b] whitespace-nowrap">
                      {doc.doc_code}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#0f172a]">
                        {doc.title}
                      </div>
                      <div className="text-[12px] text-[#64748b]">
                        {doc.meta}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#0f172a]">
                        {doc.faculty}
                      </div>
                      <div className="text-[12px] text-[#64748b]">
                        {doc.department}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#0f172a]">
                        {doc.coord_date}
                      </div>
                      <div className="text-[12px] text-[#64748b]">
                        {doc.coord_by}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#0f172a]">
                        {doc.dean_date}
                      </div>
                      <div className="text-[12px] text-[#64748b]">
                        {doc.dean_by}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] text-[#15803d] px-2.5 py-0.5 text-[11px] font-semibold">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
                        Fully Approved
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedDoc(doc)}
                        className="rounded-[6px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3 py-1.5 text-[12px] font-medium text-[#4b00fb] cursor-pointer"
                      >
                        {doc.action_label}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 flex items-center justify-between text-[12px] text-[#64748b]">
            <span>
              Showing {filtered.length} of {approvedCount} records
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#15803d]">
              <CheckCircle2 className="w-4 h-4" />
              <span>{approvedCount} Fully Approved</span>
            </span>
          </div>
        </div>
      </div>

      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[460px] bg-white border border-[#e2e8f0] rounded-[16px] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold text-[#0f172a]">
                {selectedDoc.title}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="p-1 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-[13px] text-[#475569] space-y-2">
              <div>
                <strong>Document ID:</strong>{' '}
                <span className="font-mono-code">{selectedDoc.doc_code}</span>
              </div>
              <div>
                <strong>Submitted By:</strong> {selectedDoc.faculty} (
                {selectedDoc.department})
              </div>
              <div>
                <strong>Level 1 Sign-Off:</strong> {selectedDoc.coord_by} on{' '}
                {selectedDoc.coord_date}
              </div>
              <div>
                <strong>Level 2 Sign-Off:</strong> {selectedDoc.dean_by} on{' '}
                {selectedDoc.dean_date}
              </div>
              {selectedDoc.web_view_link && (
                <a
                  href={selectedDoc.web_view_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#4b00fb] hover:underline pt-1"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Document</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
