import {
  BadgeCheck,
  CheckCircle2,
  History,
  LayoutDashboard,
  ShieldCheck,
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
  notifications: '/dean/approvals',
};

export function buildDeanNavItems(pendingCount = 3) {
  return [
    { key: 'dashboard', label: 'Dean Dashboard', icon: LayoutDashboard },
    {
      key: 'pending-approvals',
      label: 'Pending Approvals',
      icon: BadgeCheck,
      badge: pendingCount,
      badgeClass: 'bg-[#ea580c] text-[#212121]',
    },
    { key: 'approved', label: 'Approved Documents', icon: CheckCircle2 },
    { key: 'rejected', label: 'Rejected Documents', icon: XCircle },
    { key: 'coordinator-status', label: 'Coordinator Status', icon: ShieldCheck },
    { key: 'faculty-status', label: 'Faculty & Staff Status', icon: Users },
    { key: 'history', label: 'Approval History', icon: History },
  ];
}
