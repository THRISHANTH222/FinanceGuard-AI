import React, { useState, useEffect } from 'react';
import { 
  Copy, 
  Download, 
  Search, 
  Shield, 
  Clock, 
  FileJson, 
  Table, 
  RefreshCw,
  Eye,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface CryptographicAuditLog {
  id: number;
  timestamp: string;
  session_id: string;
  agent_id: string;
  user_id: string;
  original_user_request: string;
  plan_hash: string;
  tool_name: string;
  parameters: string;
  authorization_status: 'AUTHORIZED' | 'BLOCKED' | 'APPROVED' | 'REJECTED' | 'EXECUTED' | 'FAILED';
  decision: string;
  approval_user: string;
  execution_time: number;
  cryptographic_verification_result: string;
}

export const AuditLogsView: React.FC = () => {
  const [logs, setLogs] = useState<CryptographicAuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'timeline' | 'table'>('timeline');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const API_BASE = 'http://localhost:5000/api';

  const fetchCryptoLogs = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/cryptographic-audit-logs`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (err) {
      console.error('Error fetching cryptographic audit logs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCryptoLogs();
  }, []);

  const handleCopyJson = (id: number, jsonStr: string) => {
    navigator.clipboard.writeText(jsonStr);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filter logic
  const filteredLogs = logs.filter((log) => {
    const statusMatch = statusFilter === 'ALL' || log.authorization_status === statusFilter;
    const textStr = `${log.tool_name} ${log.decision} ${log.original_user_request} ${log.session_id} ${log.parameters}`.toLowerCase();
    const searchMatch = textStr.includes(searchQuery.toLowerCase());
    return statusMatch && searchMatch;
  });

  // Export functions
  const exportAsJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(filteredLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `financeguard_crypto_audit_logs_${new Date().toISOString()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const exportAsCSV = () => {
    const headers = [
      'Audit ID', 'Timestamp', 'Session ID', 'Agent ID', 'User ID', 
      'Original Request', 'Plan Hash', 'Tool Name', 'Parameters', 
      'Status', 'Decision', 'Approval User', 'Execution Time (ms)', 'Crypto Verification'
    ];
    
    const rows = filteredLogs.map(log => [
      log.id,
      log.timestamp,
      log.session_id,
      log.agent_id,
      log.user_id,
      `"${(log.original_user_request || '').replace(/"/g, '""')}"`,
      log.plan_hash,
      log.tool_name,
      `"${(log.parameters || '{}').replace(/"/g, '""')}"`,
      log.authorization_status,
      `"${(log.decision || '').replace(/"/g, '""')}"`,
      log.approval_user,
      log.execution_time,
      `"${(log.cryptographic_verification_result || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", encodeURI(csvContent));
    downloadAnchor.setAttribute("download", `financeguard_crypto_audit_logs_${new Date().toISOString()}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Status highlights mapping
  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'AUTHORIZED':
        return {
          bg: 'rgba(16, 185, 129, 0.1)',
          border: 'rgba(16, 185, 129, 0.3)',
          text: '#10b981',
          label: 'Authorized'
        };
      case 'BLOCKED':
        return {
          bg: 'rgba(245, 158, 11, 0.1)',
          border: 'rgba(245, 158, 11, 0.3)',
          text: '#f59e0b',
          label: 'Pending Approval'
        };
      case 'APPROVED':
        return {
          bg: 'rgba(59, 130, 246, 0.1)',
          border: 'rgba(59, 130, 246, 0.3)',
          text: '#3b82f6',
          label: 'Approved'
        };
      case 'REJECTED':
      case 'FAILED':
        return {
          bg: 'rgba(239, 68, 68, 0.1)',
          border: 'rgba(239, 68, 68, 0.3)',
          text: '#ef4444',
          label: status === 'REJECTED' ? 'Rejected' : 'Failed'
        };
      case 'EXECUTED':
      default:
        return {
          bg: 'rgba(59, 130, 246, 0.1)',
          border: 'rgba(59, 130, 246, 0.25)',
          text: 'var(--primary)',
          label: 'Executed'
        };
    }
  };

  // Metrics helper
  const totalLogs = logs.length;
  const blockedLogs = logs.filter(l => l.authorization_status === 'BLOCKED').length;
  const approvedLogs = logs.filter(l => l.authorization_status === 'APPROVED').length;
  const successRate = totalLogs > 0 
    ? Math.round(((totalLogs - logs.filter(l => l.authorization_status === 'FAILED').length) / totalLogs) * 100) 
    : 100;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '3rem' }}>
      
      {/* Page Controls */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginBottom: '0.5rem' }}>
        <button 
          onClick={fetchCryptoLogs} 
          className="btn btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', padding: '0.5rem 1rem' }}
        >
          <RefreshCw size={14} className={isLoading ? "spin" : ""} />
          Refresh
        </button>
        <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--card-border)' }}>
          <button
            onClick={() => setViewMode('timeline')}
            style={{
              padding: '0.5rem 0.75rem',
              backgroundColor: viewMode === 'timeline' ? 'var(--primary)' : 'rgba(255,255,255,0.02)',
              color: viewMode === 'timeline' ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.8rem'
            }}
          >
            <FileJson size={14} />
            Timeline
          </button>
          <button
            onClick={() => setViewMode('table')}
            style={{
              padding: '0.5rem 0.75rem',
              backgroundColor: viewMode === 'table' ? 'var(--primary)' : 'rgba(255,255,255,0.02)',
              color: viewMode === 'table' ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.8rem'
            }}
          >
            <Table size={14} />
            Table
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        {[
          { label: 'Total Audit Entries', val: totalLogs, desc: 'Cryptographic events' },
          { label: 'Security Holds (Blocked)', val: blockedLogs, desc: 'Gated policy actions' },
          { label: 'Approved Actions', val: approvedLogs, desc: 'Human resumes logged' },
          { label: 'Verification Score', val: `${successRate}%`, desc: 'Intact signature rate' }
        ].map((m, idx) => (
          <div key={idx} className="glass-panel" style={{ flex: 1, minWidth: '180px', padding: '1rem', borderRadius: '12px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>{m.label}</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: '#fff', display: 'block', margin: '0.25rem 0' }}>{m.val}</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{m.desc}</span>
          </div>
        ))}
      </div>

      {/* Filter and Export Bar */}
      <div className="glass-panel" style={{ padding: '1rem', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          
          {/* Search bar */}
          <div style={{ display: 'flex', flex: 1, minWidth: '280px', position: 'relative' }}>
            <Search style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} size={16} />
            <input
              type="text"
              placeholder="Search by request, tool, session, parameters..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 1rem 0.5rem 2.25rem',
                borderRadius: '8px',
                border: '1px solid var(--card-border)',
                backgroundColor: 'rgba(0,0,0,0.2)',
                color: '#fff',
                fontSize: '0.85rem'
              }}
            />
          </div>

          {/* Export & Action buttons */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={exportAsCSV}
              style={{
                padding: '0.5rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.08)',
                backgroundColor: 'rgba(255,255,255,0.02)',
                color: '#e5e7eb',
                cursor: 'pointer',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem'
              }}
            >
              <Download size={14} />
              Export CSV
            </button>
            <button
              onClick={exportAsJSON}
              style={{
                padding: '0.5rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.08)',
                backgroundColor: 'rgba(255,255,255,0.02)',
                color: '#e5e7eb',
                cursor: 'pointer',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem'
              }}
            >
              <FileJson size={14} />
              Export JSON
            </button>
          </div>
        </div>

        {/* Status filters */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem', marginRight: '0.5rem' }}>
            <SlidersHorizontal size={12} />
            Filter Status:
          </span>
          {['ALL', 'AUTHORIZED', 'BLOCKED', 'APPROVED', 'REJECTED', 'EXECUTED', 'FAILED'].map((st) => {
            const isSel = statusFilter === st;
            const style = getStatusStyle(st);
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                style={{
                  padding: '0.25rem 0.6rem',
                  borderRadius: '6px',
                  border: isSel ? `1px solid ${style.text}` : '1px solid rgba(255,255,255,0.05)',
                  backgroundColor: isSel ? style.bg : 'rgba(255,255,255,0.01)',
                  color: isSel ? style.text : 'var(--text-secondary)',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  fontWeight: isSel ? 700 : 500
                }}
              >
                {st === 'ALL' ? 'Show All' : st === 'BLOCKED' ? 'Pending Approval' : st.toLowerCase()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main View Mode Render */}
      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
          <RefreshCw size={32} className="spin" style={{ color: 'var(--primary)' }} />
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="glass-panel" style={{ padding: '4rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Shield size={48} style={{ margin: '0 auto 1rem', color: 'var(--text-muted)', opacity: 0.4 }} />
          <h3 style={{ color: '#fff', fontSize: '1.1rem', fontWeight: 600 }}>No audit logs matched filters</h3>
          <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>Try clearing the search query or selecting a different status filter.</p>
        </div>
      ) : viewMode === 'timeline' ? (
        /* TIMELINE VIEW */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', position: 'relative', paddingLeft: '1.5rem' }}>
          {/* Vertical Timeline Bar */}
          <div style={{
            position: 'absolute',
            left: '7px',
            top: '15px',
            bottom: '15px',
            width: '2px',
            backgroundColor: 'rgba(255,255,255,0.04)'
          }} />

          {filteredLogs.map((log) => {
            const status = getStatusStyle(log.authorization_status);
            const isExpanded = expandedLogId === log.id;
            
            return (
              <div key={log.id} style={{ display: 'flex', gap: '1.25rem', position: 'relative' }}>
                
                {/* Bullet node on timeline line */}
                <div style={{
                  position: 'absolute',
                  left: '-28px',
                  top: '12px',
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--bg-primary)',
                  border: `3px solid ${status.text}`,
                  boxShadow: `0 0 8px ${status.text}`,
                  zIndex: 2
                }} />

                {/* Ledger Card */}
                <div className="glass-panel" style={{
                  flex: 1,
                  padding: '1.25rem',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(255,255,255,0.01)',
                  border: `1px solid ${isExpanded ? 'var(--primary)' : 'var(--card-border)'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                  transition: 'border 0.2s ease'
                }}>
                  {/* Top line metadata */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#fff' }}>
                        {log.tool_name}()
                      </span>
                      <span style={{
                        padding: '0.15rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        backgroundColor: status.bg,
                        color: status.text,
                        border: `1px solid ${status.border}`
                      }}>
                        {status.label.toUpperCase()}
                      </span>
                      {log.execution_time > 0 && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                          <Clock size={12} />
                          {log.execution_time}ms
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>

                  {/* Core log decision */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <span style={{ fontSize: '0.85rem', color: '#f3f4f6', lineHeight: '1.4' }}>
                      <strong>Decision:</strong> {log.decision}
                    </span>
                    {log.original_user_request && (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <strong>Intent Context:</strong> "{log.original_user_request}"
                      </span>
                    )}
                  </div>

                  {/* Cryptographic Proof verification */}
                  <div style={{
                    padding: '0.5rem 0.75rem',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(0,0,0,0.25)',
                    border: '1px dashed rgba(255,255,255,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.25rem'
                  }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Shield size={12} />
                      ArmorIQ Cryptographic Verification Proof
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#9ca3af', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                      {log.cryptographic_verification_result}
                    </span>
                  </div>

                  {/* Expand / Collapse Details controls */}
                  <div>
                    <button
                      onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--primary)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        padding: 0
                      }}
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp size={12} />
                          Hide Extended Details
                        </>
                      ) : (
                        <>
                          <ChevronDown size={12} />
                          Inspect Session Parameters & Details
                        </>
                      )}
                    </button>
                  </div>

                  {/* Expandable JSON & Metadata Block */}
                  {isExpanded && (
                    <div style={{
                      marginTop: '0.5rem',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(0,0,0,0.3)',
                      border: '1px solid rgba(255,255,255,0.05)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem'
                    }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem', fontSize: '0.75rem' }}>
                        <div>
                          <span style={{ color: 'var(--text-muted)', display: 'block' }}>Session ID</span>
                          <span style={{ fontFamily: 'monospace', color: '#e5e7eb' }}>{log.session_id}</span>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)', display: 'block' }}>Agent ID</span>
                          <span style={{ fontFamily: 'monospace', color: '#e5e7eb' }}>{log.agent_id}</span>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)', display: 'block' }}>User ID</span>
                          <span style={{ fontFamily: 'monospace', color: '#e5e7eb' }}>{log.user_id}</span>
                        </div>
                        {log.plan_hash && (
                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block' }}>Plan Hash</span>
                            <span style={{ fontFamily: 'monospace', color: '#e5e7eb' }}>{log.plan_hash}</span>
                          </div>
                        )}
                        <div>
                          <span style={{ color: 'var(--text-muted)', display: 'block' }}>Approval User</span>
                          <span style={{ color: '#e5e7eb' }}>{log.approval_user}</span>
                        </div>
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Parameters JSON Payload</span>
                          <button
                            onClick={() => handleCopyJson(log.id, log.parameters)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: copiedId === log.id ? '#10b981' : 'var(--text-secondary)',
                              fontSize: '0.7rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.25rem'
                            }}
                          >
                            <Copy size={12} />
                            {copiedId === log.id ? 'Copied!' : 'Copy JSON'}
                          </button>
                        </div>
                        <pre style={{
                          margin: 0,
                          padding: '0.5rem',
                          borderRadius: '6px',
                          backgroundColor: 'rgba(0,0,0,0.5)',
                          border: '1px solid rgba(255,255,255,0.03)',
                          fontFamily: 'monospace',
                          fontSize: '0.75rem',
                          color: 'var(--secondary)',
                          overflowX: 'auto'
                        }}>
                          {JSON.stringify(JSON.parse(log.parameters || '{}'), null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="glass-panel" style={{ overflowX: 'auto', borderRadius: '12px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', color: '#e5e7eb' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--card-border)', backgroundColor: 'rgba(255,255,255,0.02)' }}>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600 }}>Timestamp</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600 }}>Action/Tool</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600 }}>Decision / Reasoning</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600 }}>Session ID</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'right', fontWeight: 600 }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => {
                const status = getStatusStyle(log.authorization_status);
                return (
                  <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'background-color 0.2s', cursor: 'pointer' }} onClick={() => { setExpandedLogId(expandedLogId === log.id ? null : log.id); setViewMode('timeline'); }}>
                    <td style={{ padding: '0.75rem 1rem', whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 700, fontFamily: 'monospace' }}>
                      {log.tool_name}()
                    </td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <span style={{
                        padding: '0.1rem 0.4rem',
                        borderRadius: '4px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        backgroundColor: status.bg,
                        color: status.text,
                        border: `1px solid ${status.border}`
                      }}>
                        {status.label}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 1rem', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.decision}
                    </td>
                    <td style={{ padding: '0.75rem 1rem', fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {log.session_id}
                    </td>
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                      <button 
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--primary)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.2rem',
                          float: 'right'
                        }}
                      >
                        <Eye size={14} />
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
