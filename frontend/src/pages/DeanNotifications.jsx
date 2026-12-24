import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Info,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import { buildDeanNavItems, DEAN_ROUTE_MAP } from '../utils/deanNav';

const ICON_MAP = {
  ASSIGNED: { Icon: ClipboardList, bg: 'bg-[#ede9fe]', color: 'text-[#4b00fb]' },
  OVERDUE: { Icon: AlertCircle, bg: 'bg-[#fee2e2]', color: 'text-[#dc2626]' },
  DEADLINE: { Icon: Clock, bg: 'bg-[#ffedd5]', color: 'text-[#ea580c]' },
  SUCCESS: { Icon: CheckCircle2, bg: 'bg-[#dcfce7]', color: 'text-[#16a34a]' },
  INFO: { Icon: Info, bg: 'bg-[#dbeafe]', color: 'text-[#2563eb]' },
};

export default function DeanNotifications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (user?.isDemo) {
      return;
    }
    api
      .get('/dean/notifications/')
      .then((res) => {
        const results = res.data?.results || [];
        setItems(results);
        if ((res.data?.unread_count || 0) > 0 || results.some((n) => !n.is_read)) {
          api.post('/dean/notifications/', {}).catch(() => {});
        }
      })
      .catch(() => setItems([]));
  }, [user?.isDemo]);

  const unreadCount = items.filter((n) => !n.is_read).length;

  const handleMarkAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try {
      await api.post('/dean/notifications/', {});
    } catch {
      // Keep optimistic UI state
    }
  };

  const handleClearAll = async () => {
    setItems([]);
    try {
      await api.delete('/dean/notifications/');
    } catch {
      // Keep optimistic UI state
    }
  };

  const handleAction = async (item) => {
    if (!item.is_read) {
      await api.post('/dean/notifications/', { id: item.id }).catch(() => {});
    }
    navigate(item.action_route || '/dean/approvals');
  };

  return (
    <PortalLayout
      title="Notifications"
      workspaceLabel="Dean Oversight"
      navItems={buildDeanNavItems(0, 'notifications')}
      activeKey="notifications"
      onSelectNav={(key) => navigate(DEAN_ROUTE_MAP[key])}
      brandBgClass="bg-[#16a6a0]"
      avatarClass="bg-[#16a6a0] text-white"
      unreadNotifications={0}
    >
      <div className="max-w-[960px] mx-auto space-y-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] text-[#475569]">
            You have {unreadCount} unread audit notifications.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={!items.length}
              className="rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] disabled:opacity-50 px-3.5 py-2 text-[12px] font-medium text-[#4b00fb] cursor-pointer"
            >
              Mark all as read
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              disabled={!items.length}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#fecaca] bg-white hover:bg-[#fef2f2] disabled:opacity-50 px-3.5 py-2 text-[12px] font-medium text-[#dc2626] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] divide-y divide-[#e2e8f0] overflow-hidden">
          {items.map((item) => {
            const cfg = ICON_MAP[item.category] || ICON_MAP.INFO;
            const Icon = cfg.Icon;
            const rowBg =
              item.category === 'OVERDUE' && !item.is_read
                ? 'bg-[#fef2f2]/60'
                : item.category === 'DEADLINE' && !item.is_read
                  ? 'bg-[#fffbeb]/60'
                  : 'bg-white';

            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 flex items-start justify-between gap-4 ${rowBg}`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${cfg.bg}`}
                  >
                    <Icon className={`w-4 h-4 ${cfg.color}`} />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-[#0f172a]">
                      {item.title}
                    </div>
                    <p className="text-[12px] text-[#64748b] mt-0.5">
                      {item.description || item.sender_label}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAction(item)}
                  className="text-[12px] font-medium text-[#4b00fb] hover:underline cursor-pointer shrink-0 pt-1"
                >
                  Open
                </button>
              </div>
            );
          })}
          {!items.length && (
            <div className="p-8 text-center text-[13px] text-[#64748b]">
              No notifications yet.
            </div>
          )}
        </div>
      </div>
    </PortalLayout>
  );
}
