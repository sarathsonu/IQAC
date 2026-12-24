import {
  BadgeCheck,
  Bell,
  CheckCircle2,
  History,
  LayoutDashboard,
  ShieldCheck,
  User,
  Users,
  XCircle,
} from 'lucide-react';

export const DEAN_ROUTE_MAP = {
  dashboard: '/dean/dashboard',
  'pending-approvals': '/dean/approvals',
  approved: '/dean/approved',
  rejected: '/dean/rejected',
  'coordinator-status': '/dean/coordinator-status',
  'faculty-status': '/dean/faculty-status',
  history: '/dean/history',
  notifications: '/dean/notifications',
  profile: '/dean/profile',
};

const LATEST_STORAGE_KEY = 'iqac_dean_latest_nav_counts';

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

export function buildDeanNavItems(unreadNotifications, activeKey = null) {
  const latest = readLatest();
  const rawUnread =
    typeof unreadNotifications === 'object' && unreadNotifications !== null
      ? unreadNotifications.unreadNotifications
      : unreadNotifications;

  let badge;
  if (activeKey === 'notifications') {
    latest.notifications = 0;
    badge = undefined;
  } else {
    if (typeof rawUnread === 'number') {
      latest.notifications = rawUnread;
    }
    const effective =
      typeof rawUnread === 'number' ? rawUnread : (latest.notifications ?? 0);
    badge = effective > 0 ? effective : undefined;
  }
  writeLatest(latest);

  return [
    { key: 'dashboard', label: 'Dean Dashboard', icon: LayoutDashboard },
    {
      key: 'pending-approvals',
      label: 'Pending Approvals',
      icon: BadgeCheck,
    },
    { key: 'approved', label: 'Approved Documents', icon: CheckCircle2 },
    { key: 'rejected', label: 'Rejected Documents', icon: XCircle },
    { key: 'coordinator-status', label: 'Coordinator Status', icon: ShieldCheck },
    { key: 'faculty-status', label: 'Faculty & Staff Status', icon: Users },
    { key: 'history', label: 'Approval History', icon: History },
    {
      key: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge,
      badgeClass: 'bg-[#dc2626]',
    },
    { key: 'profile', label: 'My Profile', icon: User },
  ];
}
