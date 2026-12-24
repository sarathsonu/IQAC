import { useEffect, useMemo, useState } from 'react';
import { Download, Eye, PackageCheck, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { NAAC_CRITERIA_LIST } from '../utils/coordinatorConstants';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

const APPROVAL_BADGE = {
  APPROVED: { label: 'Verified', cls: 'bg-[#dcfce7] text-[#14532d]' },
  PENDING_DEAN: { label: 'Under Review (Dean)', cls: 'bg-[#dbeafe] text-[#1e3a8a]' },
  PENDING_COORDINATOR: { label: 'Under Review', cls: 'bg-[#ffedd5] text-[#7c2d12]' },
  REJECTED: { label: 'Rejected', cls: 'bg-[#fee2e2] text-[#7f1d1d]' },
};

export default function CoordinatorRepository() {
  const navigate = useNavigate();

  const [docs, setDocs] = useState([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [criterionFilter, setCriterionFilter] = useState('ALL');
  const [formatFilter, setFormatFilter] = useState('ALL');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api
      .get('/coordinator/repository/')
      .then((res) => setDocs(res.data || []))
      .catch(() => setDocs([]));
  }, []);

  const departments = useMemo(
    () => Array.from(new Set(docs.map((d) => d.department).filter(Boolean))).sort(),
    [docs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      const matchesQ =
        !q ||
        d.file_name?.toLowerCase().includes(q) ||
        d.uploaded_by_name?.toLowerCase().includes(q);
      const matchesDept = deptFilter === 'ALL' || d.department === deptFilter;
      const matchesCrit =
        criterionFilter === 'ALL' || d.criterion?.includes(criterionFilter);
      const matchesFmt = formatFilter === 'ALL' || d.file_format === formatFilter;
      return matchesQ && matchesDept && matchesCrit && matchesFmt;
    });
  }, [docs, search, deptFilter, criterionFilter, formatFilter]);

  const handleCompile = () => {
    setNotice(`SSR Evidence Package compiled (${filtered.length} indexed files).`);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleDownload = (doc) => {
    if (doc.web_view_link) {
      window.open(doc.web_view_link, '_blank', 'noopener,noreferrer');
      return;
    }
    setNotice(`File metadata ready: ${doc.file_name}`);
    setTimeout(() => setNotice(''), 2500);
  };

  const navItems = buildCoordinatorNavItems(0);

  return (
    <PortalLayout
      title="Centralised Document Repository"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="repository"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-[#64748b]">
            All verified and under-review NAAC evidence documents across departments
          </p>
          <button
            type="button"
            onClick={handleCompile}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[12px] font-medium text-white cursor-pointer"
          >
            <PackageCheck className="w-4 h-4" />
            <span>Compile SSR Package</span>
          </button>
        </div>

        {notice && (
          <div className="rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-2.5 text-[13px] text-[#14532d]">
            {notice}
          </div>
        )}

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search document name or faculty..."
            className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#0f172a] placeholder:text-[#6b7280] focus:border-[#4b00fb] focus:outline-none"
          />
          <select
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
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
          >
            <option value="ALL">All Formats</option>
            <option value="PDF">PDF</option>
            <option value="XLSX">XLSX</option>
            <option value="DOCX">DOCX</option>
          </select>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#475569]">
                  <th className="py-3.5 px-4">Document Name</th>
                  <th className="py-3.5 px-4">Uploaded By</th>
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-4">Criterion</th>
                  <th className="py-3.5 px-4">Format / Size</th>
                  <th className="py-3.5 px-4">Upload Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0] text-[13px]">
                {filtered.map((doc) => {
                  const badge = APPROVAL_BADGE[doc.approval_status] || {
                    label: 'Under Review',
                    cls: 'bg-[#dbeafe] text-[#1e3a8a]',
                  };
                  return (
                    <tr key={doc.id} className="hover:bg-[#f8fafc]/70">
                      <td className="py-4 px-4 font-medium text-[#0f172a]">
                        {doc.file_name}
                      </td>
                      <td className="py-4 px-4 text-[12px] text-[#0f172a] whitespace-nowrap">
                        {doc.uploaded_by_name}
                      </td>
                      <td className="py-4 px-4 text-[12px] text-[#475569] whitespace-nowrap">
                        {doc.department || '—'}
                      </td>
                      <td className="py-4 px-4 text-[12px] text-[#475569] whitespace-nowrap">
                        {doc.criterion}
                      </td>
                      <td className="py-4 px-4 font-mono text-[12px] font-medium text-[#475569] whitespace-nowrap">
                        {doc.file_format || 'FILE'} · {doc.file_size_label || '—'}
                      </td>
                      <td className="py-4 px-4 text-[12px] text-[#475569] whitespace-nowrap">
                        {doc.uploaded_at?.slice(0, 10)}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            title="Preview"
                            className="p-1.5 rounded-[8px] text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0f172a] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload(doc)}
                            title="Download"
                            className="p-1.5 rounded-[8px] text-[#4b00fb] hover:bg-[#ede9fe] cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[13px] text-[#64748b]">
                      No documents uploaded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className={`bg-white rounded-[12px] border border-[#e2e8f0] w-full ${
              previewDoc.drive_file_id ? 'max-w-[780px]' : 'max-w-[480px]'
            } p-6 space-y-4 shadow-xl`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[#0f172a]">Document Preview</h3>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="text-[#64748b] hover:text-[#0f172a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-4 space-y-1.5 text-[13px]">
              <div className="font-semibold text-[#0f172a]">{previewDoc.file_name}</div>
              <div className="text-[#475569]">
                Uploaded by <span className="font-medium">{previewDoc.uploaded_by_name}</span>
              </div>
              <div className="text-[#475569]">
                {previewDoc.criterion} · {previewDoc.file_format} ({previewDoc.file_size_label})
              </div>
            </div>
            {previewDoc.drive_file_id ? (
              <div className="rounded-[8px] border border-[#e2e8f0] overflow-hidden bg-[#f8fafc]">
                <iframe
                  title={previewDoc.file_name}
                  src={`https://drive.google.com/file/d/${previewDoc.drive_file_id}/preview`}
                  className="w-full h-[420px] border-0"
                  allow="autoplay"
                />
              </div>
            ) : (
              <div className="rounded-[8px] border border-[#fed7aa] bg-[#fff7ed] p-3 text-[12px] text-[#9a3412]">
                No Google Drive file link is attached to this upload.
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="rounded-[8px] border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
              >
                Close
              </button>
              {previewDoc.web_view_link && (
                <button
                  type="button"
                  onClick={() => {
                    handleDownload(previewDoc);
                    setPreviewDoc(null);
                  }}
                  className="rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
                >
                  Open in Google Drive
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
