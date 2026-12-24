import { useEffect, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { buildStaffNavItems, STAFF_ROUTE_MAP } from '../utils/staffNav';

const FORMAT_BADGE = {
  PDF: 'bg-[#fee2e2] text-[#dc2626]',
  DOCX: 'bg-[#dbeafe] text-[#1d4ed8]',
  XLSX: 'bg-[#dcfce7] text-[#15803d]',
};

export default function StaffDocumentRepository() {
  const navigate = useNavigate();
  const [docs, setDocs] = useState([]);

  useEffect(() => {
    api
      .get('/staff/documents/')
      .then((res) => setDocs(res.data || []))
      .catch(() => setDocs([]));
  }, []);

  return (
    <PortalLayout
      title="My Document Repository"
      workspaceLabel="Faculty Workspace"
      navItems={buildStaffNavItems()}
      activeKey="repository"
      onSelectNav={(key) => navigate(STAFF_ROUTE_MAP[key])}
    >
      <div className="max-w-[1200px] mx-auto">
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] font-medium text-[#64748b]">
                <tr>
                  <th className="py-3.5 px-4">Document Name</th>
                  <th className="py-3.5 px-4">Associated Task</th>
                  <th className="py-3.5 px-4">NAAC Criterion</th>
                  <th className="py-3.5 px-4">File Format</th>
                  <th className="py-3.5 px-4">Upload Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {docs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[#f8fafc]/70">
                    <td className="py-3.5 px-4 font-semibold text-[#0f172a]">
                      {doc.file_name}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569]">
                      {doc.task_title || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                      {doc.criterion}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
                          FORMAT_BADGE[doc.file_format] ||
                          'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {doc.file_format || 'FILE'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                      {doc.uploaded_at}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (doc.web_view_link) {
                              window.open(doc.web_view_link, '_blank', 'noopener');
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-2.5 py-1.5 text-[12px] font-medium text-[#0f172a] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (doc.web_view_link) {
                              window.open(doc.web_view_link, '_blank', 'noopener');
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#4b00fb] hover:bg-[#3f00d4] px-2.5 py-1.5 text-[12px] font-medium text-white cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!docs.length && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#64748b]">
                      No documents uploaded yet.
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
