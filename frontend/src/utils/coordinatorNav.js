import {
  BadgeCheck,
  BarChart3,
  Bell,
  CheckSquare,
  FolderOpen,
  Layers,
  LayoutDashboard,
  ListChecks,
  TrendingUp,
  User,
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

const LATEST_STORAGE_KEY = 'iqac_coordinator_latest_nav_counts';

function readLatest() {
  try {
    return JSON.parse(localStorage.getItem(LATEST_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeLatest(value) {
  try {
    localStorage.setItem(LATEST_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

export function buildCoordinatorNavItems(options = {}, activeKey = null) {
  const { unreadNotifications } =
    typeof options === 'number'
      ? { unreadNotifications: options }
      : options || {};

  const latest = readLatest();
  let badge;
  if (activeKey === 'notifications') {
    latest.notifications = 0;
    badge = undefined;
  } else {
    if (typeof unreadNotifications === 'number') {
      latest.notifications = unreadNotifications;
    }
    const effective =
      typeof unreadNotifications === 'number'
        ? unreadNotifications
        : (latest.notifications ?? 0);
    badge = effective > 0 ? effective : undefined;
  }
  writeLatest(latest);

  return [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'faculty', label: 'Faculty Management', icon: Users },
    { key: 'assign', label: 'Assign Tasks', icon: CheckSquare },
    { key: 'all-tasks', label: 'All Assigned Tasks', icon: ListChecks },
    {
      key: 'approvals',
      label: 'Pending Approvals',
      icon: BadgeCheck,
    },
    { key: 'master', label: 'Master Dashboard', icon: TrendingUp },
    { key: 'criteria', label: 'NAAC Criteria', icon: Layers },
    { key: 'repository', label: 'Document Repository', icon: FolderOpen },
    { key: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    {
      key: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge,
      badgeClass: 'bg-[#dc2626]',
    },
    { key: 'settings', label: 'My Profile', icon: User },
  ];
}
