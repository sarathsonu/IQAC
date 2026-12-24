import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PortalLayout from '../components/PortalLayout';
import {
  buildCoordinatorNavItems,
  COORDINATOR_ROUTE_MAP,
} from '../utils/coordinatorNav';

const CATEGORY_TONE = {
  SUCCESS: { bg: 'bg-[#dcfce7]', text: 'text-[#14532d]', Icon: FileCheck2 },
  OVERDUE: { bg: 'bg-[#fee2e2]', text: 'text-[#dc2626]', Icon: AlertTriangle },
  DEADLINE: { bg: 'bg-[#ffedd5]', text: 'text-[#7c2d12]', Icon: Clock },
  ASSIGNED: { bg: 'bg-[#dbeafe]', text: 'text-[#1e3a8a]', Icon: CheckCircle2 },
  INFO: { bg: 'bg-[#dbeafe]', text: 'text-[#1e3a8a]', Icon: CheckCircle2 },
};

export default function CoordinatorNotifications() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [tab, setTab] = useState('ALL');

  useEffect(() => {
    api
      .get('/coordinator/notifications/')
      .then((res) => {
        setItems(res.data?.results || []);
        setUnreadCount(res.data?.unread_count || 0);
      })
      .catch(() => setItems([]));
  }, []);

  const filtered = useMemo(() => {
    if (tab === 'ALL') return items;
    if (tab === 'Submissions') return items.filter((n) => n.category === 'SUCCESS');
    return items.filter((n) => n.category === 'OVERDUE' || n.category === 'DEADLINE');
  }, [items, tab]);

  const handleAction = async (item) => {
    if (!item.is_read) {
      await api.post('/coordinator/notifications/', { id: item.id }).catch(() => {});
    }
    navigate(item.action_route || '/coordinator/tasks');
  };

  const navItems = buildCoordinatorNavItems(unreadCount);

  return (
    <PortalLayout
      title="Coordinator Notifications"
      workspaceLabel="Coordinator Admin"
      navItems={navItems}
      activeKey="notifications"
      onSelectNav={(key) => navigate(COORDINATOR_ROUTE_MAP[key])}
      unreadNotifications={unreadCount}
    >
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'ALL', label: `All (${items.length})` },
            { key: 'Submissions', label: 'Submissions' },
            { key: 'Overdue Alerts', label: 'Overdue Alerts' },
          ].map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-3.5 py-2 rounded-[8px] text-[12px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#4b00fb] text-white'
                    : 'bg-white border border-[#e2e8f0] text-[#0f172a] hover:bg-[#f8fafc]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] divide-y divide-[#e2e8f0] shadow-[0px_1px_1px_rgba(0,0,0,0.05)] overflow-hidden">
          {filtered.map((item) => {
            const tone = CATEGORY_TONE[item.category] || CATEGORY_TONE.INFO;
            const Icon = tone.Icon;
            return (
              <div
                key={item.id}
                className={`p-4 flex flex-wrap items-start justify-between gap-4 ${
                  !item.is_read ? 'bg-[#ede9fe]/20' : 'bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`h-9 w-9 rounded-full ${tone.bg} ${tone.text} flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[14px] font-medium text-[#0f172a]">
                      {item.title}
                    </div>
                    <div className="text-[12px] text-[#475569] mt-0.5">
                      {item.description || item.sender_label}
                    </div>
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
          {filtered.length === 0 && (
            <div className="p-8 text-center text-[13px] text-[#64748b]">
              No notifications yet.
            </div>
          )}
        </div>
      </div>
    </PortalLayout>
  );
}
