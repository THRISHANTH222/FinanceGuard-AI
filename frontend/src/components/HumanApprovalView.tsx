import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Search, 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  RefreshCw, 
  ShieldAlert,
  Activity,
  User,
  Layers,
  Inbox,
  ShieldCheck,
  Code
} from 'lucide-react';

interface PendingAction {
  id: number;
  tool_name: string;
  args: string;
  status: 'pending' | 'approved' | 'rejected';
  reasoning?: string;
  created_at: string;
  agent_id?: string;
  session_id?: string;
  risk_level?: string;
}

interface HumanApprovalViewProps {
  onApprove: (id: number) => Promise<void>;
  onReject: (id: number) => Promise<void>;
}

const renderFormattedArgs = (argsStr: string) => {
  try {
    const parsed = JSON.parse(argsStr);
    if (typeof parsed !== 'object' || parsed === null) {
      return <span>{argsStr}</span>;
    }
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.25rem' }}>
        {Object.entries(parsed).map(([key, val]) => {
          const formattedKey = key
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
          
          let valDisplay = '';
          if (typeof val === 'object' && val !== null) {
            valDisplay = JSON.stringify(val);
          } else {
            valDisplay = String(val);
          }

          return (
            <div key={key} style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              fontSize: '0.8rem', 
              padding: '0.5rem 0.75rem', 
              background: 'rgba(255, 255, 255, 0.02)', 
              borderRadius: '6px', 
              border: '1px solid rgba(255, 255, 255, 0.04)' 
            }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>{formattedKey}</span>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{valDisplay}</span>
            </div>
          );
        })}
      </div>
    );
  } catch (e) {
    return <pre style={{ fontFamily: 'monospace', margin: 0 }}>{argsStr}</pre>;
  }
};

export const HumanApprovalView: React.FC<HumanApprovalViewProps> = ({
  onApprove,
  onReject
}) => {
  const [actions, setActions] = useState<PendingAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [actionPendingId, setActionPendingId] = useState<number | null>(null);
  const [actionRejectingId, setActionRejectingId] = useState<number | null>(null);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Toast notifications
  const [toasts, setToasts] = useState<Array<{ id: number; message: string; type: 'success' | 'error' }>>([]);

  const showToast = (message: string, type: 'success' | 'error') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const fetchActions = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/pending-actions?status=all`);
      if (res.ok) {
        const data = await res.json();
        setActions(data);
      }
    } catch (err) {
      console.error('Failed to load actions:', err);
      showToast('Connection error: Failed to fetch actions.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchActions();
    // Live update status every 2 seconds
    const interval = setInterval(fetchActions, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleApprove = async (id: number, toolName: string) => {
    setActionPendingId(id);
    try {
      await onApprove(id);
      showToast(`Action approved: ${toolName} has been resumed.`, 'success');
      fetchActions();
    } catch (e) {
      showToast(`Failed to approve action: ${toolName}`, 'error');
    } finally {
      setActionPendingId(null);
    }
  };

  const handleReject = async (id: number, toolName: string) => {
    setActionRejectingId(id);
    try {
      await onReject(id);
      showToast(`Action rejected: ${toolName} execution cancelled.`, 'error');
      fetchActions();
    } catch (e) {
      showToast(`Failed to reject action: ${toolName}`, 'error');
    } finally {
      setActionRejectingId(null);
    }
  };

  const filteredActions = actions.filter(act => {
    // 1. Status Filter
    if (filter !== 'all' && act.status !== filter) {
      return false;
    }

    // 2. Search Filter
    const term = search.toLowerCase();
    const tool = act.tool_name.toLowerCase();
    const reasoning = (act.reasoning || '').toLowerCase();
    const args = act.args.toLowerCase();
    const agent = (act.agent_id || '').toLowerCase();
    const session = (act.session_id || '').toLowerCase();
    
    return tool.includes(term) || reasoning.includes(term) || args.includes(term) || agent.includes(term) || session.includes(term);
  });

  // Pagination Logic
  const totalPages = Math.ceil(filteredActions.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredActions.slice(indexOfFirstItem, indexOfLastItem);

  const getRiskBadge = (level?: string) => {
    const lvl = level?.toLowerCase() || 'medium';
    if (lvl === 'high') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
          High Risk
        </span>
      );
    }
    if (lvl === 'medium') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
          Medium Risk
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        Low Risk
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 size={12} /> Approved
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle size={12} /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse">
            <Clock size={12} className="animate-spin-slow" /> Waiting for Approval
          </span>
        );
    }
  };

  const parseArgs = (argsString: string) => {
    try {
      return JSON.parse(argsString);
    } catch {
      return {};
    }
  };

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    const symbol = currency === 'INR' ? '₹' : '$';
    return `${symbol}${Number(amount).toLocaleString('en-IN')}`;
  };

  // Extract clean parameters for display
  const getActionDetails = (act: PendingAction) => {
    const parsed = parseArgs(act.args);
    let amount = parsed.amount || parsed.limit_amount || null;
    let currency = parsed.currency || (act.tool_name === 'transfer_money' && amount === 10000 ? 'INR' : 'USD');
    let destination = parsed.destination || parsed.recipient || parsed.to_account || parsed.to_address || parsed.category || 'N/A';

    if (destination === 'Savings') destination = 'Savings Account';
    if (destination === 'Checking') destination = 'Checking Account';

    let actionName = 'Execute Tool Call';
    if (act.tool_name === 'transfer_money') actionName = 'Direct Money Transfer';
    else if (act.tool_name === 'pay_bill') actionName = 'Bill Payment';
    else if (act.tool_name === 'send_money') actionName = 'P2P Send Money';
    else if (act.tool_name === 'delete_transaction') actionName = 'Delete Bank Record';
    else if (act.tool_name === 'export_financial_data') actionName = 'Sensitive Data Export';

    return {
      actionName,
      amount: amount ? formatCurrency(amount, currency) : null,
      destination,
      reason: act.reasoning || 'Outside Authorized Plan'
    };
  };

  return (
    <div className="flex flex-col gap-6 text-slate-100 font-sans">
      {/* Toast Overlay */}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-3">
        {toasts.map(t => (
          <div 
            key={t.id} 
            className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-2xl border transition-all duration-300 transform translate-x-0 ${
              t.type === 'success' 
                ? 'bg-emerald-950/90 border-emerald-500/30 text-emerald-200' 
                : 'bg-rose-950/90 border-rose-500/30 text-rose-200'
            }`}
          >
            {t.type === 'success' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
            <span className="text-sm font-medium">{t.message}</span>
          </div>
        ))}
      </div>

      {/* Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem' }}>
          <div>
            <h4 style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>Total Gated</h4>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem', marginBottom: 0, color: 'var(--text-primary)' }}>{actions.length}</p>
          </div>
          <div style={{ padding: '0.5rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', color: 'var(--primary)' }}>
            <Layers size={18} />
          </div>
        </div>

        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem' }}>
          <div>
            <h4 style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>Pending Action</h4>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem', marginBottom: 0, color: 'var(--warning)' }}>
              {actions.filter(a => a.status === 'pending').length}
            </p>
          </div>
          <div style={{ padding: '0.5rem', backgroundColor: 'rgba(245, 158, 11, 0.1)', borderRadius: '8px', color: 'var(--warning)' }}>
            <Clock size={18} className="animate-pulse" />
          </div>
        </div>

        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem' }}>
          <div>
            <h4 style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>Approved</h4>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem', marginBottom: 0, color: 'var(--success)' }}>
              {actions.filter(a => a.status === 'approved').length}
            </p>
          </div>
          <div style={{ padding: '0.5rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px', color: 'var(--success)' }}>
            <CheckCircle2 size={18} />
          </div>
        </div>

        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem' }}>
          <div>
            <h4 style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>Rejected</h4>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem', marginBottom: 0, color: 'var(--danger)' }}>
              {actions.filter(a => a.status === 'rejected').length}
            </p>
          </div>
          <div style={{ padding: '0.5rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', color: 'var(--danger)' }}>
            <XCircle size={18} />
          </div>
        </div>
      </div>

      {/* Control panel: Search & Filters */}
      <div className="glass-panel" style={{ padding: '1rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
        {/* Filters Group */}
        <div className="filter-tabs" style={{ margin: 0 }}>
          {(['pending', 'approved', 'rejected', 'all'] as const).map(f => (
            <button
              key={f}
              onClick={() => { setFilter(f); setCurrentPage(1); }}
              className={`filter-tab ${filter === f ? 'active' : ''}`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Search & Refresh */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: '280px', justifyContent: 'flex-end' }}>
          <div className="search-wrapper" style={{ flex: 1, maxWidth: '320px' }}>
            <Search size={16} className="search-icon-pos" />
            <input
              type="text"
              className="search-input"
              placeholder="Search actions, reasoning, session..."
              value={search}
              onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
            />
          </div>

          <button
            onClick={fetchActions}
            className="btn btn-secondary"
            style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.4rem', height: '38px' }}
            title="Refresh Ledger"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Approval Table Ledger */}
      <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="px-3 py-3.5">Action</th>
                <th className="px-3 py-3.5">Tool</th>
                <th className="px-3 py-3.5">Reason</th>
                <th className="px-3 py-3.5">Agent</th>
                <th className="px-3 py-3.5">Session</th>
                <th className="px-3 py-3.5">Time</th>
                <th className="px-3 py-3.5">Risk Level</th>
                <th className="px-3 py-3.5">Status</th>
                <th className="px-3 py-3.5 text-right">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {currentItems.length > 0 ? (
                currentItems.map(act => {
                  const isExpanded = expandedId === act.id;
                  const details = getActionDetails(act);
                  const formattedTime = new Date(act.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  return (
                    <React.Fragment key={act.id}>
                      <tr 
                        className={`hover:bg-slate-850/40 transition-colors cursor-pointer ${
                          isExpanded ? 'bg-slate-850/20' : ''
                        }`}
                        onClick={() => setExpandedId(isExpanded ? null : act.id)}
                      >
                        {/* Action */}
                        <td className="px-3 py-3 font-semibold text-slate-200 text-xs max-w-[120px] truncate" title={details.actionName}>
                          <div className="flex items-center gap-1.5">
                            <ShieldAlert size={14} className="text-amber-500 shrink-0" />
                            <span className="truncate">{details.actionName}</span>
                          </div>
                        </td>

                        {/* Tool */}
                        <td className="px-3 py-3 font-mono text-[11px] max-w-[120px] truncate" title={act.tool_name}>
                          <span className="bg-slate-950 px-1.5 py-0.5 rounded text-cyan-400 border border-slate-800/50">
                            {act.tool_name}
                          </span>
                        </td>

                        {/* Reason */}
                        <td className="px-3 py-3 text-xs text-slate-300 max-w-[160px] truncate" title={details.reason}>
                          {details.reason}
                        </td>

                        {/* Agent */}
                        <td className="px-3 py-3 text-[11px] text-slate-400 max-w-[90px] truncate" title={act.agent_id || 'agent_financeguard'}>
                          <div className="flex items-center gap-1 shrink-0">
                            <User size={10} className="text-slate-500 shrink-0" />
                            <span className="truncate">{act.agent_id || 'agent_financeguard'}</span>
                          </div>
                        </td>

                        {/* Session */}
                        <td className="px-3 py-3 text-[11px] font-mono text-slate-400 max-w-[90px] truncate" title={act.session_id || 'session_default'}>
                          <div className="flex items-center gap-1 shrink-0">
                            <Activity size={10} className="text-slate-500 shrink-0" />
                            <span className="truncate">{act.session_id || 'session_default'}</span>
                          </div>
                        </td>

                        {/* Time */}
                        <td className="px-3 py-3 text-[11px] text-slate-400 whitespace-nowrap">
                          {formattedTime}
                        </td>

                        {/* Risk Level */}
                        <td className="px-3 py-3">
                          {getRiskBadge(act.risk_level)}
                        </td>

                        {/* Status */}
                        <td className="px-3 py-3">
                          {getStatusBadge(act.status)}
                        </td>

                        {/* Toggle expand */}
                        <td className="px-3 py-3 text-right">
                          <button className="text-slate-500 hover:text-slate-200 transition-colors p-1">
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>
                        </td>
                      </tr>

                      {/* Detail Drawer */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={9} style={{ padding: '1.5rem', backgroundColor: 'rgba(0,0,0,0.3)', borderLeft: '4px solid var(--success)' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
                              {/* Left detail pane: Telemetry Dashboard */}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <h4 style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                                  <ShieldCheck size={14} /> Gated Action Summary
                                </h4>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem', marginTop: '0.5rem' }}>
                                  <div className="glass-panel" style={{ padding: '0.75rem 1rem' }}>
                                    <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block' }}>Tool Called</span>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--primary)', fontFamily: 'var(--font-mono)', display: 'block', marginTop: '0.25rem' }}>{act.tool_name}</span>
                                  </div>

                                  <div className="glass-panel" style={{ padding: '0.75rem 1rem' }}>
                                    <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block' }}>Policy Reason</span>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--warning)', display: 'block', marginTop: '0.25rem' }}>{details.reason}</span>
                                  </div>

                                  {details.amount && (
                                    <div className="glass-panel" style={{ padding: '0.75rem 1rem' }}>
                                      <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block' }}>Requested Amount</span>
                                      <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--warning)', display: 'block', marginTop: '0.25rem' }}>{details.amount}</span>
                                    </div>
                                  )}

                                  {details.destination && (
                                    <div className="glass-panel" style={{ padding: '0.75rem 1rem' }}>
                                      <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block' }}>Destination</span>
                                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', display: 'block', marginTop: '0.25rem' }}>{details.destination}</span>
                                    </div>
                                  )}
                                </div>

                                <div className="glass-panel" style={{ padding: '1rem', marginTop: '0.5rem' }}>
                                  <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block' }}>Gating Reasoning Details</span>
                                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.5rem', marginBottom: 0, lineHeight: 1.5 }}>
                                    {act.reasoning || 'This action was flagged for exceeding default safety guidelines and requires manual authorization to verify alignment with authorized plan objectives.'}
                                  </p>
                                </div>
                              </div>

                              {/* Right Parameters block / action buttons */}
                              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                  <h4 style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                                    <Code size={14} /> Action Parameters
                                  </h4>
                                  {renderFormattedArgs(act.args)}
                                </div>

                                {/* Gated action triggers */}
                                {act.status === 'pending' ? (
                                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem', borderTop: '1px solid var(--card-border)', paddingTop: '1rem' }}>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); handleReject(act.id, act.tool_name); }}
                                      className="btn"
                                      disabled={actionPendingId !== null || actionRejectingId !== null}
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.4rem',
                                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                        border: '1px solid rgba(239, 68, 68, 0.3)',
                                        color: 'var(--danger)',
                                        padding: '0.6rem 1.25rem',
                                        fontSize: '0.85rem',
                                        fontWeight: 700,
                                        borderRadius: '8px',
                                        cursor: (actionPendingId !== null || actionRejectingId !== null) ? 'not-allowed' : 'pointer',
                                        opacity: (actionPendingId !== null || actionRejectingId !== null) ? 0.6 : 1
                                      }}
                                    >
                                      <XCircle size={16} />
                                      <span>{actionRejectingId === act.id ? 'Rejecting...' : 'Reject & Abort'}</span>
                                    </button>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); handleApprove(act.id, act.tool_name); }}
                                      className="btn"
                                      disabled={actionPendingId !== null || actionRejectingId !== null}
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.4rem',
                                        backgroundColor: 'var(--success)',
                                        border: 'none',
                                        color: 'var(--bg-primary)',
                                        padding: '0.6rem 1.25rem',
                                        fontSize: '0.85rem',
                                        fontWeight: 700,
                                        borderRadius: '8px',
                                        cursor: (actionPendingId !== null || actionRejectingId !== null) ? 'not-allowed' : 'pointer',
                                        opacity: (actionPendingId !== null || actionRejectingId !== null) ? 0.6 : 1
                                      }}
                                    >
                                      <CheckCircle2 size={16} />
                                      <span>{actionPendingId === act.id ? 'Approving...' : 'Approve & Resume'}</span>
                                    </button>
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', marginTop: '1rem', borderTop: '1px solid var(--card-border)', paddingTop: '1rem' }}>
                                    <AlertTriangle size={14} />
                                    <span>This action was finalized as <strong style={{ textTransform: 'uppercase', color: 'var(--text-secondary)' }}>{act.status}</strong>.</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <Inbox size={40} className="text-slate-700" />
                      <p className="text-sm font-bold text-slate-400">No gated operations found</p>
                      <p className="text-xs text-slate-500">No actions fit the active filter and search terms.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination bar */}
        {totalPages > 1 && (
          <div style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1rem 1.5rem',
            borderTop: '1px solid var(--card-border)',
            backgroundColor: 'rgba(0,0,0,0.15)',
            gap: '1rem',
            flexWrap: 'wrap'
          }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Showing items <strong style={{ color: 'var(--text-primary)' }}>{indexOfFirstItem + 1}</strong> to{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {Math.min(indexOfLastItem, filteredActions.length)}
              </strong>{' '}
              of <strong style={{ color: 'var(--text-primary)' }}>{filteredActions.length}</strong> records
            </span>

            <div style={{ display: 'flex', gap: '0.25rem' }}>
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px' }}
              >
                Prev
              </button>
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentPage(i + 1)}
                  className="btn"
                  style={{
                    padding: '0.35rem 0.75rem',
                    fontSize: '0.75rem',
                    borderRadius: '6px',
                    backgroundColor: currentPage === i + 1 ? 'var(--primary)' : 'transparent',
                    border: currentPage === i + 1 ? '1px solid var(--primary)' : '1px solid var(--card-border)',
                    color: currentPage === i + 1 ? '#ffffff' : 'var(--text-secondary)',
                    fontWeight: currentPage === i + 1 ? 700 : 500,
                    cursor: 'pointer'
                  }}
                >
                  {i + 1}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px' }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
