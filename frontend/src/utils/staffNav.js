import {
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  FolderOpen,
  LayoutDashboard,
  User,
  XCircle,
} from 'lucide-react';

export const STAFF_ROUTE_MAP = {
  dashboard: '/staff/dashboard',
  tasks: '/staff/tasks',
  completed: '/staff/completed',
  pending: '/staff/pending',
  rejected: '/staff/rejected',
  repository: '/staff/repository',
  notifications: '/staff/notifications',
  profile: '/staff/profile',
};

const LATEST_STORAGE_KEY = 'iqac_staff_latest_nav_counts';

function readJsonStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || '{}');
  } catch {
    return {};
  }
}

function writeJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota/privacy errors
  }
}

function resolveNotificationBadge(rawUnread, activeKey, latest) {
  if (activeKey === 'notifications') {
    latest.notifications = 0;
    return undefined;
  }

  if (typeof rawUnread === 'number') {
    latest.notifications = rawUnread;
  }

  const effectiveUnread =
    typeof rawUnread === 'number' ? rawUnread : (latest.notifications ?? 0);

  return effectiveUnread > 0 ? effectiveUnread : undefined;
}

export function buildStaffNavItems(counts = {}, activeKey = null) {
  const latest = readJsonStorage(LATEST_STORAGE_KEY);

  const items = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    {
      key: 'tasks',
      label: 'My Assigned Tasks',
      icon: ClipboardList,
    },
    {
      key: 'completed',
      label: 'Completed Tasks',
      icon: CheckCircle2,
    },
    {
      key: 'pending',
      label: 'Pending Tasks',
      icon: Clock,
    },
    {
      key: 'rejected',
      label: 'Rejected Tasks',
      icon: XCircle,
    },
    { key: 'repository', label: 'Document Repository', icon: FolderOpen },
    {
      key: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: resolveNotificationBadge(counts.unread, activeKey, latest),
      badgeClass: 'bg-[#dc2626]',
    },
    { key: 'profile', label: 'My Profile', icon: User },
  ];

  writeJsonStorage(LATEST_STORAGE_KEY, latest);

  return items;
}
