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

const SEEN_STORAGE_KEY = 'iqac_staff_seen_nav_counts';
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

function resolveBadge(key, rawCount, activeKey, seen, latest) {
  if (typeof rawCount === 'number') {
    latest[key] = rawCount;
  }
  const effectiveCount = typeof rawCount === 'number' ? rawCount : latest[key];

  if (activeKey === key && typeof effectiveCount === 'number') {
    seen[key] = effectiveCount;
    return undefined;
  }

  if (typeof rawCount !== 'number' || rawCount <= 0) {
    if (typeof rawCount === 'number' && rawCount === 0 && (seen[key] ?? 0) > 0) {
      seen[key] = 0;
    }
    return undefined;
  }

  if (typeof seen[key] === 'number') {
    if (rawCount < seen[key]) {
      seen[key] = rawCount;
      return undefined;
    }
    if (rawCount === seen[key]) {
      return undefined;
    }
  }

  return rawCount;
}

export function buildStaffNavItems(counts = {}, activeKey = null) {
  const seen = readJsonStorage(SEEN_STORAGE_KEY);
  const latest = readJsonStorage(LATEST_STORAGE_KEY);

  const items = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    {
      key: 'tasks',
      label: 'My Assigned Tasks',
      icon: ClipboardList,
      badge: resolveBadge('tasks', counts.total, activeKey, seen, latest),
    },
    {
      key: 'completed',
      label: 'Completed Tasks',
      icon: CheckCircle2,
      badge: resolveBadge('completed', counts.completed, activeKey, seen, latest),
      badgeClass: 'bg-[#16a34a]/40',
    },
    {
      key: 'pending',
      label: 'Pending Tasks',
      icon: Clock,
      badge: resolveBadge('pending', counts.pending, activeKey, seen, latest),
      badgeClass: 'bg-[#ea580c]/40',
    },
    {
      key: 'rejected',
      label: 'Rejected Tasks',
      icon: XCircle,
      badge: resolveBadge('rejected', counts.rejected, activeKey, seen, latest),
      badgeClass: 'bg-[#dc2626]',
    },
    { key: 'repository', label: 'Document Repository', icon: FolderOpen },
    {
      key: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: resolveBadge('notifications', counts.unread, activeKey, seen, latest),
      badgeClass: 'bg-[#dc2626]',
    },
    { key: 'profile', label: 'My Profile', icon: User },
  ];

  writeJsonStorage(SEEN_STORAGE_KEY, seen);
  writeJsonStorage(LATEST_STORAGE_KEY, latest);

  return items;
}
