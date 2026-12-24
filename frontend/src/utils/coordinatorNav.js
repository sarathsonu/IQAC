import {
  BadgeCheck,
  BarChart3,
  Bell,
  CheckSquare,
  FolderOpen,
  Layers,
  LayoutDashboard,
  ListChecks,
  Settings,
  TrendingUp,
  Users,
} from 'lucide-react';

export const COORDINATOR_ROUTE_MAP = {
  dashboard: '/coordinator/dashboard',
  faculty: '/coordinator/faculty',
  assign: '/coordinator/assign',
  'all-tasks': '/coordinator/tasks',
  approvals: '/coordinator/approvals',
  master: '/coordinator/master',
  criteria: '/coordinator/criteria',
  repository: '/coordinator/repository',
  reports: '/coordinator/reports',
  notifications: '/coordinator/notifications',
  settings: '/coordinator/settings',
};

export function buildCoordinatorNavItems(options = {}) {
  const { unreadNotifications, pendingApprovals } =
    typeof options === 'number'
      ? { unreadNotifications: options, pendingApprovals: undefined }
      : options || {};

  return [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'faculty', label: 'Faculty Management', icon: Users },
    { key: 'assign', label: 'Assign Tasks', icon: CheckSquare },
    { key: 'all-tasks', label: 'All Assigned Tasks', icon: ListChecks },
    {
      key: 'approvals',
      label: 'Pending Approvals',
      icon: BadgeCheck,
      badge: pendingApprovals,
      badgeClass: 'bg-[#ea580c]',
    },
    { key: 'master', label: 'Master Dashboard', icon: TrendingUp },
    { key: 'criteria', label: 'NAAC Criteria', icon: Layers },
    { key: 'repository', label: 'Document Repository', icon: FolderOpen },
    { key: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    {
      key: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadNotifications,
      badgeClass: 'bg-[#dc2626]',
    },
    { key: 'settings', label: 'Settings', icon: Settings },
  ];
}
