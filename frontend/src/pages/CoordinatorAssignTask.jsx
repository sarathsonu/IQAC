import { useEffect, useState } from 'react';
import { CheckSquare } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import {
  DEPARTMENTS,
  NAAC_CRITERIA_LIST,
} from '../utils/coordinatorConstants';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

export default function CoordinatorAssignTask() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [facultyList, setFacultyList] = useState([]);
  const [scope, setScope] = useState(() =>
    searchParams.get('dept') ? 'DEPARTMENT' : 'ONE'
  );
  const [selectedFacultyId, setSelectedFacultyId] = useState('');
  const [selectedFacultyIds, setSelectedFacultyIds] = useState([]);
  const [department, setDepartment] = useState(
    searchParams.get('dept') || 'Commerce'
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [criterion, setCriterion] = useState(
    searchParams.get('criterion') || 'Criterion III'
  );
  const [subCriterion, setSubCriterion] = useState('');
  const [requiredDocuments, setRequiredDocuments] = useState('');
  const [assignedDate, setAssignedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [deadline, setDeadline] = useState('');
  const [priority, setPriority] = useState('HIGH');
  const [instructions, setInstructions] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/coordinator/faculty/')
      .then((res) => {
        const list = res.data || [];
        setFacultyList(list);
        if (list.length > 0) {
          setSelectedFacultyId(String(list[0].id));
          if (!searchParams.get('dept')) {
            setDepartment(list[0].department || 'Commerce');
          }
        }
      })
      .catch(() => setFeedback('Unable to load faculty list.'));
  }, [searchParams]);

  const handleFacultyChange = (id) => {
    setSelectedFacultyId(id);
    const match = facultyList.find((f) => String(f.id) === String(id));
    if (match) setDepartment(match.department || '');
  };

  const toggleMultiFaculty = (id) => {
    setSelectedFacultyIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const createTasks = async (taskStatus) => {
    setFeedback('');
    if (!title.trim() || !description.trim() || !deadline) {
      setFeedback('Please fill in Task Title, Task Description, and Submission Deadline.');
      return;
    }

    if (scope === 'ONE' && !selectedFacultyId) {
      setFeedback('Please select a faculty member.');
      return;
    }
    if (scope === 'MULTIPLE' && selectedFacultyIds.length === 0) {
      setFeedback('Please select at least one faculty member.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/coordinator/tasks/', {
        scope,
        faculty_id: scope === 'ONE' ? Number(selectedFacultyId) : undefined,
        faculty_ids: scope === 'MULTIPLE' ? selectedFacultyIds : undefined,
        department,
        title: title.trim(),
        description: description.trim(),
        criterion,
        sub_criterion: subCriterion.trim(),
        required_documents: requiredDocuments.trim(),
        assigned_date: assignedDate,
        due_date: deadline,
        priority,
        status: taskStatus,
        instructions: instructions.trim(),
      });
      navigate('/coordinator/tasks');
    } catch (err) {
      setFeedback(
        err.response?.data?.detail || 'Unable to assign task. Please check inputs.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const navItems = buildCoordinatorNavItems(0);

  return (
    <PortalLayout
      title="Assign Task to Faculty"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="assign"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
    >
      <div className="w-full space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-[#64748b]">
            Assign NAAC audit deliverables to an individual faculty member, multiple faculty, or an entire department
          </p>
          <button
            type="button"
            onClick={() => navigate('/coordinator/tasks')}
            className="text-[13px] font-medium text-[#4b00fb] hover:underline cursor-pointer"
          >
            View All Assigned Tasks
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            createTasks('PENDING');
          }}
          className="bg-white border border-[#e2e8f0] rounded-[12px] p-6 sm:p-8 space-y-6 shadow-[0px_1px_1px_rgba(0,0,0,0.05)]"
        >
          {feedback && (
            <div className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 text-[13px] text-[#dc2626]">
              {feedback}
            </div>
          )}

          {/* Assignment Scope */}
          <div className="space-y-2">
            <label className="block text-[12px] font-medium text-[#0f172a]">
              Assignment Scope
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { key: 'ONE', label: 'One Faculty Member' },
                { key: 'MULTIPLE', label: 'Multiple Faculty Members' },
                { key: 'DEPARTMENT', label: 'Entire Department' },
              ].map((opt) => {
                const active = scope === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setScope(opt.key)}
                    className={`flex items-center gap-2.5 px-3.5 py-3 rounded-[8px] border text-left text-[13px] font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[#ede9fe]/40 border-[#4b00fb] text-[#0f172a]'
                        : 'bg-white border-[#e2e8f0] text-[#0f172a] hover:bg-[#f8fafc]'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full flex items-center justify-center border ${
                        active
                          ? 'bg-[#4b00fb] border-[#4b00fb]'
                          : 'bg-white border-[#6b7280]'
                      }`}
                    >
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scope === 'ONE' && (
              <>
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-[#0f172a]">
                    Select Faculty Member *
                  </label>
                  <select
                    value={selectedFacultyId}
                    onChange={(e) => handleFacultyChange(e.target.value)}
                    className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
                  >
                    {facultyList.length === 0 && (
                      <option value="">No faculty members found</option>
                    )}
                    {facultyList.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.full_name} ({f.login_id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-[#0f172a]">
                    Department
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={department}
                    className="w-full rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-[14px] text-[#475569]"
                  />
                </div>
              </>
            )}

            {scope === 'MULTIPLE' && (
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-[12px] font-medium text-[#0f172a]">
                  Select Multiple Faculty Members *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 p-3 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc]">
                  {facultyList.map((f) => (
                    <label
                      key={f.id}
                      className="flex items-center gap-2 text-[13px] text-[#0f172a] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedFacultyIds.includes(f.id)}
                        onChange={() => toggleMultiFaculty(f.id)}
                        className="rounded border-[#cbd5e1] text-[#4b00fb] focus:ring-[#4b00fb]"
                      />
                      <span>
                        {f.full_name}{' '}
                        <span className="text-[#64748b]">({f.department})</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {scope === 'DEPARTMENT' && (
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-[12px] font-medium text-[#0f172a]">
                  Select Department *
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Task Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Submit Alumni Engagement & Placement Report"
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] placeholder:text-[#6b7280] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Task Description *
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the audit requirement and expected data format..."
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] placeholder:text-[#6b7280] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                NAAC Criterion *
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
                NAAC Sub-Criterion
              </label>
              <input
                type="text"
                value={subCriterion}
                onChange={(e) => setSubCriterion(e.target.value)}
                placeholder="e.g., 3.4.3 Research Publications"
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] placeholder:text-[#6b7280] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Required Documents
              </label>
              <input
                type="text"
                value={requiredDocuments}
                onChange={(e) => setRequiredDocuments(e.target.value)}
                placeholder="Comma-separated, e.g., Signed Excel Summary, PDF Reprints"
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] placeholder:text-[#6b7280] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Assignment Date
              </label>
              <input
                type="date"
                value={assignedDate}
                onChange={(e) => setAssignedDate(e.target.value)}
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Submission Deadline *
              </label>
              <input
                type="date"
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

            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0f172a]">
                Additional Instructions
              </label>
              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Optional note for faculty member"
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] text-[#0f172a] placeholder:text-[#6b7280] focus:border-[#4b00fb] focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-[#e2e8f0] pt-4 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/coordinator/tasks')}
              className="rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-4 py-2.5 text-[14px] font-medium text-[#0f172a] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => createTasks('DRAFT')}
              className="rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] disabled:opacity-60 px-4 py-2.5 text-[14px] font-medium text-[#0f172a] cursor-pointer"
            >
              Save as Draft
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-2.5 text-[14px] font-medium text-white cursor-pointer"
            >
              <CheckSquare className="w-4 h-4" />
              <span>{submitting ? 'Assigning...' : 'Assign Task'}</span>
            </button>
          </div>
        </form>
      </div>
    </PortalLayout>
  );
}
