import { LogOut, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function DashboardPlaceholder({ title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f5f7fa] p-6 sm:p-10">
      <div className="max-w-3xl mx-auto bg-white border border-[#e2e8f0] rounded-[16px] p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-[#e2e8f0] pb-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[8px] bg-[#ede9fe] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-[#4b00fb]" />
            </div>
            <div>
              <h1 className="text-[20px] font-bold text-[#0f172a]">{title}</h1>
              <p className="text-[12px] text-[#475569]">
                IQAC Audit Management Portal · Authenticated Session
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3.5 py-2 text-[13px] font-medium text-[#0f172a] cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-[#475569]" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[14px]">
          <div className="rounded-[8px] bg-[#f8fafc] border border-[#e2e8f0] p-4">
            <div className="text-[12px] text-[#64748b]">Full Name</div>
            <div className="font-semibold text-[#0f172a] mt-0.5">
              {user?.full_name || '—'}
            </div>
          </div>
          <div className="rounded-[8px] bg-[#f8fafc] border border-[#e2e8f0] p-4">
            <div className="text-[12px] text-[#64748b]">Login ID</div>
            <div className="font-mono-code font-medium text-[#0f172a] mt-0.5">
              {user?.login_id}
            </div>
          </div>
          <div className="rounded-[8px] bg-[#f8fafc] border border-[#e2e8f0] p-4">
            <div className="text-[12px] text-[#64748b]">Role</div>
            <div className="font-semibold text-[#4b00fb] mt-0.5">
              {user?.role}
            </div>
          </div>
          <div className="rounded-[8px] bg-[#f8fafc] border border-[#e2e8f0] p-4">
            <div className="text-[12px] text-[#64748b]">Department</div>
            <div className="font-semibold text-[#0f172a] mt-0.5">
              {user?.department || '—'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
