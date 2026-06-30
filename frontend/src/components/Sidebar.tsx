import React from 'react';
import { 
  LayoutDashboard, 
  Receipt, 
  ShieldCheck, 
  FileText, 
  Shield,
  ChevronDown,
  Sparkles
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  pendingCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  pendingCount
}) => {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', name: 'Transactions', icon: Receipt },
    { id: 'ai-assistant', name: 'AI Assistant', icon: Sparkles },
    { id: 'approvals', name: 'Approvals', icon: ShieldCheck, badge: pendingCount },
    { id: 'audit', name: 'Audit Logs', icon: FileText }
  ];

  return (
    <aside style={{
      width: '280px',
      height: '100vh',
      backgroundColor: '#09090b',
      borderRight: '1px solid var(--card-border)',
      display: 'flex',
      flexDirection: 'column',
      padding: '1.75rem 1rem',
      justifyContent: 'space-between',
      flexShrink: 0,
      fontFamily: 'var(--font-sans)',
      boxSizing: 'border-box'
    }}>
      {/* Brand Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0 0.5rem', marginBottom: '2rem' }}>
        <div style={{
          background: 'linear-gradient(135deg, var(--primary) 0%, #1d4ed8 100%)',
          width: '38px',
          height: '38px',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Shield size={20} style={{ color: '#ffffff' }} />
        </div>
        <div>
          <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#ffffff', margin: 0, letterSpacing: '-0.02em', lineHeight: '1.2' }}>
            FinanceGuard AI
          </h2>
          <span style={{ fontSize: '0.7rem', color: '#6b7280', display: 'block', fontWeight: 500 }}>
            Your Finance Assistant
          </span>
        </div>
      </div>

      {/* Navigation menu */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1 }}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: isActive ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
                color: isActive ? '#ffffff' : '#9ca3af',
                border: 'none',
                borderRadius: '12px',
                padding: '0.75rem 1rem',
                width: '100%',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                textAlign: 'left'
              }}
              className="sidebar-link"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Icon size={18} style={{ color: isActive ? 'var(--primary)' : '#9ca3af' }} />
                <span style={{ fontSize: '0.875rem', fontWeight: isActive ? 600 : 500 }}>{item.name}</span>
              </div>
              {item.badge !== undefined && item.badge > 0 && (
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  backgroundColor: 'rgba(239, 68, 68, 0.15)',
                  color: '#ef4444',
                  borderRadius: '6px',
                  padding: '0.1rem 0.4rem',
                  border: '1px solid rgba(239, 68, 68, 0.2)'
                }}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Profile Info Footer */}
      <div style={{
        borderTop: '1px solid var(--card-border)',
        paddingTop: '1.25rem',
        marginTop: 'auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        cursor: 'pointer',
        padding: '1.25rem 0.5rem 0 0.5rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            backgroundColor: 'var(--primary)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: '0.875rem'
          }}>
            D
          </div>
          <div>
            <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: '#ffffff', margin: 0 }}>
              Demo User
            </h4>
            <span style={{ fontSize: '0.7rem', color: '#6b7280', display: 'block' }}>
              demo@financeguard.ai
            </span>
          </div>
        </div>
        <ChevronDown size={14} style={{ color: '#6b7280' }} />
      </div>
    </aside>
  );
};
