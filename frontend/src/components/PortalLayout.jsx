import { useState } from 'react';
import { Bell, Landmark, LogOut, Menu, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function PortalLayout({
  title,
  workspaceLabel,
  navItems,
  activeKey,
  onSelectNav,
  unreadNotifications = 0,
  brandBgClass = 'bg-[#4b00fb]',
  avatarClass = 'bg-[#ede9fe] text-[#4b00fb]',
  children,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = (user?.full_name || user?.login_id || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full bg-[#142b4a] text-white w-[256px]">
      <div>
        {/* Brand */}
        <div className="h-[64px] px-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`h-9 w-9 rounded-[8px] ${brandBgClass} flex items-center justify-center shrink-0`}>
              <Landmark className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-[14px] font-semibold leading-5 text-white">
                IQAC Portal
              </div>
              <div className="text-[12px] leading-4 text-[#d5e3ff]">
                {workspaceLabel}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-[#d5e3ff] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.key === activeKey;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onSelectNav?.(item.key);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[8px] text-[13px] font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-[#4b00fb] text-white'
                    : 'text-[#d5e3ff] hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold text-white ${
                      item.badgeClass || 'bg-white/15'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Logout */}
      <div className="p-3 border-t border-white/10">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[8px] text-[13px] font-medium text-[#d5e3ff] hover:bg-white/10 hover:text-white transition cursor-pointer"
        >
          <LogOut className="w-[18px] h-[18px]" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f5f7fa]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-[64px] bg-white border-b border-[#e2e8f0] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#475569] hover:bg-[#f1f5f9] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-[18px] sm:text-[20px] font-semibold text-[#0f172a] truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onSelectNav?.('notifications')}
              className="relative p-2 rounded-lg text-[#475569] hover:bg-[#f1f5f9] cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#dc2626]" />
              )}
            </button>

            <div className="flex items-center gap-2.5">
              <div className={`h-9 w-9 rounded-full ${avatarClass} flex items-center justify-center text-[13px] font-semibold`}>
                {initials}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-[13px] font-semibold text-[#0f172a] leading-4">
                  {user?.full_name || user?.login_id}
                </div>
                <div className="text-[11px] text-[#64748b] leading-4">
                  {user?.role === 'COORDINATOR' || user?.role === 'ADMIN'
                    ? 'IQAC Coordinator'
                    : user?.role === 'DEAN'
                      ? 'Dean · Academic & QA'
                      : user?.department || 'Faculty Member'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] px-3 py-1.5 text-[12px] font-medium text-[#0f172a] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-[#475569]" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
