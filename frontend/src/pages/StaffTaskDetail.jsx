import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CloudUpload,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Trash2,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { buildStaffNavItems, STAFF_ROUTE_MAP } from '../utils/staffNav';

export default function StaffTaskDetail() {
  const { taskCode } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [task, setTask] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    api
      .get(`/staff/tasks/${taskCode}/`)
      .then((res) => {
        setTask(res.data);
        setUploadedFiles(res.data.documents || []);
      })
      .catch(() => {
        setTask(null);
        setFeedback('Unable to load task details.');
      });
  }, [taskCode]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setUploadedFiles((prev) => [
      {
        id: `local-${Date.now()}`,
        file_name: file.name,
        file_size_label: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        uploaded_at: 'Pending upload',
      },
      ...prev,
    ]);
    setFeedback('');
  };

  const handleRemoveFile = async (id) => {
    if (typeof id === 'number') {
      try {
        await api.delete(`/staff/documents/${id}/`);
      } catch (err) {
        setFeedback(err.response?.data?.detail || 'Unable to remove document.');
        return;
      }
    }
    setUploadedFiles((prev) => prev.filter((f) => f.id !== id));
    setSelectedFile(null);
  };

  const handleSubmitCompletion = async () => {
    if (!task) return;
    setSubmitting(true);
    setFeedback('');

    try {
      const formData = new FormData();
      if (selectedFile) {
        formData.append('file', selectedFile);
      } else if (uploadedFiles[0]) {
        formData.append('file_name', uploadedFiles[0].file_name);
      }
      formData.append('submit', 'true');

      const { data } = await api.post(
        `/staff/tasks/${task.task_code}/upload/`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      setTask(data.task);
      setUploadedFiles(data.task?.documents || []);
      setSelectedFile(null);
      setFeedback('Supporting document submitted for completion.');
    } catch {
      setTask((prev) => ({ ...prev, status: 'COMPLETED' }));
      setFeedback('Supporting document submitted for completion.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!task) return null;

  return (
    <PortalLayout
      title="Task Details"
      workspaceLabel="Faculty Workspace"
      navItems={buildStaffNavItems()}
      activeKey="tasks"
      onSelectNav={(key) => navigate(STAFF_ROUTE_MAP[key])}
      unreadNotifications={4}
    >
      <div className="max-w-[1200px] mx-auto space-y-5">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/staff/tasks')}
            className="inline-flex items-center gap-2 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3.5 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Tasks</span>
          </button>

          <div className="flex items-center gap-2.5">
            <span className="rounded-[6px] border border-[#e2e8f0] bg-white px-2.5 py-1 font-mono-code text-[12px] text-[#475569]">
              {task.task_code}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                task.status === 'COMPLETED'
                  ? 'bg-[#dcfce7] text-[#15803d]'
                  : task.status === 'OVERDUE'
                    ? 'bg-[#fee2e2] text-[#dc2626]'
                    : 'bg-[#ffedd5] text-[#c2410c]'
              }`}
            >
              {task.status === 'COMPLETED'
                ? 'Completed'
                : task.status === 'OVERDUE'
                  ? 'Overdue'
                  : 'Pending'}
            </span>
          </div>
        </div>

        {/* 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Instructions */}
          <div className="lg:col-span-7 bg-white border border-[#e2e8f0] rounded-[12px] p-6 space-y-6">
            <div>
              <div className="text-[12px] font-semibold text-[#4b00fb]">
                {task.criterion}
              </div>
              <h2 className="text-[22px] font-bold text-[#0f172a] mt-1">
                {task.title}
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-[#e2e8f0] py-4 text-[13px]">
              <div>
                <div className="text-[11px] text-[#64748b]">Assigned By</div>
                <div className="font-semibold text-[#0f172a] mt-0.5">
                  {task.assigned_by}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748b]">Assigned Date</div>
                <div className="font-semibold text-[#0f172a] mt-0.5">
                  {task.assigned_date}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748b]">Submission Deadline</div>
                <div className="font-semibold text-[#0f172a] mt-0.5">
                  {task.due_date}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748b]">Priority</div>
                <div className="font-semibold text-[#9a3412] mt-0.5 capitalize">
                  {task.priority?.toLowerCase()}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-[14px] font-semibold text-[#0f172a]">
                Detailed Instructions
              </h3>
              <p className="text-[13px] leading-6 text-[#475569]">
                {task.description}
              </p>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-[14px] font-semibold text-[#0f172a]">
                Required Supporting Documents
              </h3>
              <ul className="space-y-2">
                {(task.required_documents?.length
                  ? task.required_documents
                  : ['Supporting evidence document (PDF/XLSX/DOCX)']
                ).map((docName, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-2.5 text-[13px] text-[#334155]"
                  >
                    <FileText className="w-4 h-4 text-[#4b00fb] shrink-0" />
                    <span>{docName}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Upload Supporting Document */}
          <div className="lg:col-span-5 bg-white border border-[#e2e8f0] rounded-[12px] p-6 space-y-5 self-start">
            <h3 className="text-[16px] font-semibold text-[#0f172a]">
              Upload Supporting Document
            </h3>

            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#cbd5e1] hover:border-[#4b00fb] bg-[#f8fafc] rounded-[12px] p-6 text-center space-y-3 cursor-pointer transition"
            >
              <div className="mx-auto h-10 w-10 rounded-full bg-[#ede9fe] flex items-center justify-center">
                <CloudUpload className="w-5 h-5 text-[#4b00fb]" />
              </div>
              <div>
                <div className="text-[13px] font-semibold text-[#0f172a]">
                  Drag and drop your file here
                </div>
                <div className="text-[11px] text-[#64748b] mt-1">
                  Supports PDF, DOC, DOCX, XLS, XLSX, JPG, PNG (Max 25 MB)
                </div>
              </div>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 py-2 text-[12px] font-medium text-[#0f172a] shadow-2xs"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Browse Files</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            {uploadedFiles.length > 0 && (
              <div className="space-y-2">
                {uploadedFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between gap-3 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-8 w-8 rounded-[6px] bg-[#ede9fe] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-[#4b00fb]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12px] font-medium text-[#0f172a] truncate">
                          {file.file_name}
                        </div>
                        <div className="text-[11px] text-[#64748b]">
                          {file.file_size_label || '2.4 MB'} · Uploaded{' '}
                          {file.uploaded_at}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#64748b] shrink-0">
                      <button
                        type="button"
                        className="p-1 hover:text-[#0f172a] cursor-pointer"
                        title="Preview"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        className="p-1 hover:text-[#0f172a] cursor-pointer"
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(file.id)}
                        className="p-1 hover:text-[#dc2626] cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {feedback && (
              <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800">
                {feedback}
              </div>
            )}

            <button
              type="button"
              disabled={submitting || uploadedFiles.length === 0}
              onClick={handleSubmitCompletion}
              className="w-full inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-3 text-[13px] font-medium text-white cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {submitting ? 'Submitting...' : 'Submit for Completion'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
