import { useEffect, useState } from 'react';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { NAAC_CRITERIA_LIST } from '../utils/coordinatorConstants';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

export default function CoordinatorEditTask() {
  const { taskId } = useParams();
  const navigate = useNavigate();

  const [facultyList, setFacultyList] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [criterion, setCriterion] = useState('Criterion I');
  const [deadline, setDeadline] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [requiredDocuments, setRequiredDocuments] = useState('');
  const [instructions, setInstructions] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get(`/coordinator/tasks/${taskId}/`),
      api.get('/coordinator/faculty/'),
    ])
      .then(([taskRes, facRes]) => {
        const t = taskRes.data;
        setFacultyList(facRes.data || []);
        setTitle(t.title || '');
        setDescription(t.description || '');
        setFacultyId(String(t.assigned_to_id || ''));
        setCriterion(t.criterion || 'Criterion I');
        setDeadline(t.due_date || '');
        setPriority(t.priority || 'MEDIUM');
        setRequiredDocuments(
          Array.isArray(t.required_documents)
            ? t.required_documents.join(', ')
            : t.required_documents || ''
        );
        setInstructions(t.instructions || '');
      })
      .catch(() => setError('Unable to load task details.'));
  }, [taskId]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.patch(`/coordinator/tasks/${taskId}/`, {
        title: title.trim(),
        description: description.trim(),
        faculty_id: facultyId ? Number(facultyId) : undefined,
        criterion,
        due_date: deadline,
        priority,
        required_documents: requiredDocuments.trim(),
        instructions: instructions.trim(),
      });
      navigate('/coordinator/tasks');
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/coordinator/tasks/${taskId}/`);
      navigate('/coordinator/tasks');
    } catch {
      setError('Unable to delete task.');
      setShowDeleteModal(false);
    }
  };

  const navItems = buildCoordinatorNavItems(0);

  return (
    <PortalLayout
      title="Edit / Delete Assigned Task"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="all-tasks"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="w-full space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/coordinator/tasks')}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3 py-1.5 text-[12px] font-medium text-[#0f172a] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <span className="rounded-[8px] bg-[#f1f5f9] px-3 py-1 font-mono text-[12px] font-medium text-[#475569]">
            {taskId}
          </span>
        </div>

        <form
          onSubmit={handleSave}
          className="bg-white border border-[#e2e8f0] rounded-[12px] p-6 sm:p-8 space-y-5 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]"
        >
          {error && (
            <div className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 text-[13px] text-[#dc2626]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Task Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Task Description
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Assigned Faculty Member
              </label>
              <select
                value={facultyId}
                onChange={(e) => setFacultyId(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
              >
                {facultyList.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.full_name} ({f.department})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                NAAC Criterion
              </label>
              <select
                value={criterion}
                onChange={(e) => setCriterion(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
              >
                {NAAC_CRITERIA_LIST.map((c) => (
                  <option key={c.code} value={c.short}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Submission Deadline
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
              >
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Required Documents
              </label>
              <input
                type="text"
                value={requiredDocuments}
                onChange={(e) => setRequiredDocuments(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Additional Instructions
              </label>
              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-[#e2e8f0] pt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#dc2626] hover:bg-[#b91c1c] px-4 py-2.5 text-[14px] font-medium text-white cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Task</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/coordinator/tasks')}
                className="rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-4 py-2.5 text-[14px] font-medium text-[#0f172a] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-2.5 text-[14px] font-medium text-white cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-[12px] border border-[#e2e8f0] w-full max-w-[420px] p-6 space-y-4 shadow-xl">
            <h3 className="text-[16px] font-semibold text-[#0f172a]">
              Confirm Delete Task
            </h3>
            <p className="text-[13px] text-[#475569]">
              Delete <span className="font-semibold text-[#0f172a]">{taskId}</span>? This will permanently remove the assignment.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="rounded-[8px] border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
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
