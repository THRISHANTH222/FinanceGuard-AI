import { useState, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { SpendingReportView } from './components/SpendingReportView';
import { BudgetsView } from './components/BudgetsView';
import { AuditLogsView } from './components/AuditLogsView';
import { HumanApprovalView } from './components/HumanApprovalView';
import { SettingsView } from './components/SettingsView';
import { Sparkles, Terminal, Send, RefreshCw } from 'lucide-react';

const API_BASE = 'http://localhost:5000/api';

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
              padding: '0.4rem 0.6rem', 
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

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [agentStatus, setAgentStatus] = useState<'idle' | 'thinking' | 'executing'>('idle');
  const [openaiKey, setOpenaiKey] = useState(() => localStorage.getItem('fg_openai_key') || '');
  const [minimizeOverlay, setMinimizeOverlay] = useState(false);

  // Core Data States
  const [transactions, setTransactions] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [pendingActions, setPendingActions] = useState<any[]>([]);
  const [capturedPlan, setCapturedPlan] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionPendingId, setActionPendingId] = useState<number | null>(null);
  const [actionRejectingId, setActionRejectingId] = useState<number | null>(null);

  // Chat message history integrated into main app context
  const [chatMessages, setChatMessages] = useState<any[]>([
    {
      sender: 'agent',
      text: "Hello! I am FinanceGuard AI, your autonomous security analyst. I can scan your SQLite database to categorize pending transactions, check budget alerts, find unusual spending, and compile financial reports. \n\nWhat would you like me to audit today?",
      timestamp: new Date()
    }
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (activeTab === 'ai-assistant') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, agentStatus, activeTab]);

  // Sync OpenAI key with localstorage
  useEffect(() => {
    localStorage.setItem('fg_openai_key', openaiKey);
  }, [openaiKey]);

  // Load all data
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [txRes, bRes, aRes, cpRes] = await Promise.all([
        fetch(`${API_BASE}/transactions`),
        fetch(`${API_BASE}/budgets`),
        fetch(`${API_BASE}/alerts`),
        fetch(`${API_BASE}/captured-plan`)
      ]);

      if (txRes.ok) setTransactions(await txRes.json());
      if (bRes.ok) setBudgets(await bRes.json());
      if (aRes.ok) setAlerts(await aRes.json());
      if (cpRes.ok) setCapturedPlan(await cpRes.json());
    } catch (err) {
      console.error('Error connecting to backend API. Please make sure backend is running.', err);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPendingActions = async () => {
    try {
      const res = await fetch(`${API_BASE}/pending-actions?status=pending`);
      if (res.ok) {
        const data = await res.json();
        setPendingActions(data);
        if (data.length === 0) {
          setMinimizeOverlay(false);
        }
      }
    } catch (err) {
      console.error('Error fetching pending actions:', err);
    }
  };

  useEffect(() => {
    loadData();
    loadPendingActions();
    
    // Poll pending actions and latest plan every 1.5s to capture dynamic state
    const interval = setInterval(async () => {
      await loadPendingActions();
      try {
        const cpRes = await fetch(`${API_BASE}/captured-plan`);
        if (cpRes.ok) {
          setCapturedPlan(await cpRes.json());
        }
      } catch (err) {
        console.error('Error polling captured plan:', err);
      }
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  const handleApproveAction = async (id: number) => {
    setActionPendingId(id);
    try {
      const res = await fetch(`${API_BASE}/pending-actions/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        await loadPendingActions();
        await loadData();
      }
    } catch (err) {
      console.error('Error approving action:', err);
    } finally {
      setActionPendingId(null);
    }
  };

  const handleRejectAction = async (id: number) => {
    setActionRejectingId(id);
    try {
      const res = await fetch(`${API_BASE}/pending-actions/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        await loadPendingActions();
        await loadData();
      }
    } catch (err) {
      console.error('Error rejecting action:', err);
    } finally {
      setActionRejectingId(null);
    }
  };

  // Post chat message to agent
  const handleSendAgentMessage = async (message: string) => {
    // Append user message immediately
    setChatMessages(prev => [...prev, { sender: 'user', text: message, timestamp: new Date() }]);
    setAgentStatus('thinking');
    
    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
        })
      });

      if (!res.ok) {
        throw new Error('Agent failed to process request');
      }

      const data = await res.json();
      
      // Append agent response
      setChatMessages(prev => [...prev, {
        sender: 'agent',
        text: data.response,
        timestamp: new Date(),
        logs: data.logs
      }]);

      await loadData();
      await loadPendingActions();
    } catch (err) {
      console.error('Chat error:', err);
      setChatMessages(prev => [...prev, {
        sender: 'agent',
        text: "Sorry, I encountered an error while communicating with my cognitive orchestrator. Please make sure the backend is running.",
        timestamp: new Date()
      }]);
    } finally {
      setAgentStatus('idle');
    }
  };

  // Add a manual transaction
  const handleAddTransaction = async (tx: any) => {
    try {
      const res = await fetch(`${API_BASE}/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tx)
      });
      if (res.ok) {
        await loadData();
      } else {
        throw new Error('Failed to record transaction');
      }
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  // Update budget limit
  const handleUpdateBudget = async (category: string, limit_amount: number) => {
    try {
      const res = await fetch(`${API_BASE}/budgets/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, limit_amount })
      });
      if (res.ok) {
        await loadData();
      } else {
        throw new Error('Failed to update budget limit');
      }
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  // Trigger manual categorization via AI agent
  const handleTriggerCategorize = async () => {
    setAgentStatus('thinking');
    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: "Run auto-categorization on all my pending transactions" })
      });
      if (res.ok) {
        await loadData();
      } else {
        throw new Error('AI auto-categorization request failed');
      }
    } catch (err) {
      console.error(err);
      throw err;
    } finally {
      setAgentStatus('idle');
    }
  };

  // Render tab content
  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardView 
            transactions={transactions} 
            budgets={budgets} 
            alerts={alerts}
            pendingActions={pendingActions}
            capturedPlan={capturedPlan}
            agentStatus={agentStatus}
            onNavigate={(tab) => setActiveTab(tab)}
            chatMessages={chatMessages}
            onSendMessage={handleSendAgentMessage}
            onApproveAction={handleApproveAction}
            onRejectAction={handleRejectAction}
          />
        );
      case 'transactions':
        return (
          <TransactionsView 
            transactions={transactions}
            onAddTransaction={handleAddTransaction}
            onTriggerCategorize={handleTriggerCategorize}
            agentStatus={agentStatus}
          />
        );
      case 'ai-assistant':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, height: 'calc(100vh - 120px)', gap: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '1.5rem', flex: 1, minHeight: 0 }}>
              {/* Left Column: Chat Feed */}
              <div className="glass-panel" style={{
                flex: 2,
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                backgroundColor: 'var(--card-bg)',
                overflow: 'hidden'
              }}>
                {/* Header */}
                <div style={{
                  padding: '1rem 1.25rem',
                  borderBottom: '1px solid var(--card-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Sparkles size={16} style={{ color: 'var(--primary)' }} />
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>AI Assistant Chat</h3>
                  </div>
                  {agentStatus !== 'idle' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <RefreshCw size={12} className="spin" style={{ color: 'var(--warning)', animation: 'spin 1.5s linear infinite' }} />
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Thinking...</span>
                    </div>
                  )}
                </div>

                {/* Messages Feed */}
                <div style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.25rem'
                }}>
                  {chatMessages.map((msg, idx) => {
                    const isUser = msg.sender === 'user';
                    return (
                      <div key={idx} style={{
                        display: 'flex',
                        justifyContent: isUser ? 'flex-end' : 'flex-start',
                        alignItems: 'flex-start',
                        gap: '0.75rem'
                      }}>
                        {!isUser && (
                          <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(59, 130, 246, 0.1)',
                            color: 'var(--primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            <Sparkles size={16} />
                          </div>
                        )}

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', maxWidth: '75%' }}>
                          <div style={{
                            backgroundColor: isUser ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 255, 255, 0.02)',
                            border: isUser ? '1px solid rgba(59, 130, 246, 0.25)' : '1px solid var(--card-border)',
                            borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                            padding: '0.75rem 1rem',
                            color: '#ffffff',
                            fontSize: '0.875rem',
                            lineHeight: '1.4',
                            whiteSpace: 'pre-line'
                          }}>
                            {msg.text}
                            
                            <div style={{
                              display: 'flex',
                              justifyContent: 'flex-end',
                              marginTop: '0.35rem',
                              fontSize: '0.7rem',
                              color: 'var(--text-muted)'
                            }}>
                              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>

                          {/* Quick command buttons attached to latest agent message */}
                          {!isUser && idx === chatMessages.length - 1 && (
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                              <button 
                                onClick={() => handleSendAgentMessage("Show Report")}
                                className="btn btn-secondary"
                                style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                                disabled={agentStatus !== 'idle'}
                              >
                                Show Report
                              </button>
                              <button 
                                onClick={() => handleSendAgentMessage("Top Categories")}
                                className="btn btn-secondary"
                                style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                                disabled={agentStatus !== 'idle'}
                              >
                                Top Categories
                              </button>
                              <button 
                                onClick={() => handleSendAgentMessage("Budget Alerts")}
                                className="btn btn-secondary"
                                style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                                disabled={agentStatus !== 'idle'}
                              >
                                Budget Alerts
                              </button>
                            </div>
                          )}
                        </div>

                        {isUser && (
                          <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--primary)',
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            flexShrink: 0
                          }}>
                            D
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Chat Input form */}
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const input = form.elements.namedItem('chat-input') as HTMLInputElement;
                    if (!input.value.trim() || agentStatus !== 'idle') return;
                    handleSendAgentMessage(input.value);
                    input.value = '';
                  }}
                  style={{
                    padding: '0.75rem 1rem',
                    borderTop: '1px solid var(--card-border)',
                    backgroundColor: 'rgba(0, 0, 0, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem'
                  }}
                >
                  <input
                    name="chat-input"
                    type="text"
                    placeholder="Ask me anything about your finances..."
                    style={{
                      flex: 1,
                      backgroundColor: 'transparent',
                      border: 'none',
                      color: '#ffffff',
                      fontSize: '0.875rem',
                      outline: 'none',
                      padding: '0.5rem 0'
                    }}
                    disabled={agentStatus !== 'idle'}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{
                      width: '32px',
                      height: '32px',
                      padding: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    disabled={agentStatus !== 'idle'}
                  >
                    <Send size={14} />
                  </button>
                </form>
              </div>

              {/* Right Column: Plan Info */}
              <div className="glass-panel" style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: 'var(--card-bg)',
                padding: '1.25rem',
                gap: '1rem',
                overflowY: 'auto'
              }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>Authorized AI Plan</h3>
                {capturedPlan ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>User Request:</span>
                      <span style={{ fontSize: '0.8rem', color: '#ffffff', fontWeight: 500 }}>"{capturedPlan.user_request}"</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.2rem' }}>
                      <div>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.3rem' }}>Plan Progress:</span>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', paddingLeft: '0.2rem' }}>
                          {(() => {
                            let steps: string[] = [];
                            try {
                              steps = JSON.parse(capturedPlan.planned_steps || '[]');
                            } catch (e) {}

                            let stepProgress: Array<{ name: string; status: string }> = [];
                            try {
                              stepProgress = JSON.parse(capturedPlan.step_progress || '[]');
                            } catch (e) {}

                            if (stepProgress.length !== steps.length) {
                              stepProgress = steps.map((s: string) => ({ name: s, status: 'pending' }));
                            }

                            return stepProgress.map((sp, idx) => {
                              let label = sp.name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                              if (sp.name === 'transfer_money' && sp.status === 'completed') {
                                label = 'Transfer Completed';
                              } else if (sp.name === 'categorize_transactions') {
                                label = 'Categorize';
                              }

                              let icon = '○';
                              let color = 'var(--text-muted)';
                              let textStyle: React.CSSProperties = { color: 'var(--text-muted)' };

                              if (sp.status === 'completed') {
                                icon = '✔';
                                color = 'var(--success)';
                                textStyle = { color: 'var(--success)' };
                              } else if (sp.status === 'blocked' || sp.status === 'waiting_approval') {
                                icon = '⏸';
                                color = 'var(--warning)';
                                label = 'Waiting for Approval';
                                textStyle = { color: 'var(--warning)', fontWeight: 'bold' };
                              } else if (sp.status === 'executing') {
                                icon = '🔄';
                                color = 'var(--primary)';
                                textStyle = { color: 'var(--primary)' };
                              } else if (sp.status === 'rejected' || sp.status === 'failed') {
                                icon = '✖';
                                color = 'var(--danger)';
                                textStyle = { color: 'var(--danger)' };
                              }

                              return (
                                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem' }}>
                                  <span style={{ color, width: '1rem', display: 'inline-flex', justifyContent: 'center' }}>
                                    {icon}
                                  </span>
                                  <span style={textStyle}>{label}</span>
                                </div>
                              );
                            });
                          })()}
                        </div>
                      </div>

                      <div>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.15rem' }}>Allowed Tools:</span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                          {JSON.parse(capturedPlan.allowed_tools || '[]').map((tool: string, idx: number) => (
                            <span key={idx} style={{
                              fontSize: '0.65rem',
                              color: 'var(--primary)',
                              backgroundColor: 'rgba(59, 130, 246, 0.08)',
                              border: '1px solid rgba(59, 130, 246, 0.15)',
                              padding: '0.05rem 0.25rem',
                              borderRadius: '4px'
                            }}>
                              {tool}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderTop: '1px dashed var(--card-border)',
                      paddingTop: '0.4rem',
                      marginTop: '0.2rem'
                    }}>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        HASH: <span style={{ color: 'var(--text-secondary)' }}>{capturedPlan.plan_hash.substring(0, 12)}...</span>
                      </span>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                        {new Date(capturedPlan.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: '0.5rem', color: 'var(--text-muted)' }}>
                    <Sparkles size={24} style={{ opacity: 0.3 }} />
                    <span style={{ fontSize: '0.8rem' }}>No active plan authorized.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      case 'reports':
        return <SpendingReportView transactions={transactions} />;
      case 'budgets':
        return (
          <BudgetsView 
            budgets={budgets}
            onUpdateBudget={handleUpdateBudget}
          />
        );
      case 'approvals':
        return (
          <HumanApprovalView 
            onApprove={handleApproveAction}
            onReject={handleRejectAction}
          />
        );
      case 'audit':
        return <AuditLogsView />;
      case 'settings':
        return (
          <SettingsView 
            openaiKey={openaiKey}
            setOpenaiKey={setOpenaiKey}
          />
        );
      default:
        return (
          <DashboardView 
            transactions={transactions} 
            budgets={budgets} 
            alerts={alerts}
            pendingActions={pendingActions}
            capturedPlan={capturedPlan}
            agentStatus={agentStatus}
            onNavigate={setActiveTab}
            chatMessages={chatMessages}
            onSendMessage={handleSendAgentMessage}
            onApproveAction={handleApproveAction}
            onRejectAction={handleRejectAction}
          />
        );
    }
  };

  return (
    <div className="app-container">
      {/* Left Sidebar */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        pendingCount={pendingActions.length}
      />

      {/* Center main workspace (takes full remaining width) */}
      <main className="main-content" style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '2rem', overflowY: 'auto' }}>
        
        {/* Workspace Top Header - Hidden for Dashboard, custom styling for others */}
        {activeTab !== 'dashboard' && (() => {
          const getHeaderDetails = (tab: string) => {
            switch (tab) {
              case 'transactions':
                return {
                  title: 'Transactions Ledger',
                  subtitle: 'Review, search, and audit all bank and cash transactions.'
                };
              case 'ai-assistant':
                return {
                  title: 'AI Assistant',
                  subtitle: 'Interact with FinanceGuard AI to automate audits, report generation, and spend tracking.'
                };
              case 'approvals':
                return {
                  title: 'Policy Approvals',
                  subtitle: 'Manage and review actions gated by ArmorIQ security policies.'
                };
              case 'audit':
                return {
                  title: 'Audit Logs',
                  subtitle: 'Cryptographically verified security timeline and operation logs.'
                };
              case 'reports':
                return {
                  title: 'Spending Report',
                  subtitle: 'Detailed analysis of category outgoings, disposable cash, and savings rate.'
                };
              case 'budgets':
                return {
                  title: 'Budgets & Thresholds',
                  subtitle: 'Configure category limits and threshold alert gating rules.'
                };
              default:
                return {
                  title: tab,
                  subtitle: 'FinanceGuard AI security ledger monitoring dashboard'
                };
            }
          };
          const { title, subtitle } = getHeaderDetails(activeTab);
          return (
            <header className="app-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid var(--card-border)' }}>
              <div className="header-title">
                <h1 style={{ fontSize: '1.8rem', fontWeight: 700, margin: 0, color: '#ffffff' }}>{title}</h1>
                <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{subtitle}</p>
              </div>
              
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <button 
                  onClick={loadData}
                  className="btn btn-secondary"
                  style={{ padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.8rem' }}
                >
                  Sync Database
                </button>
                <div className="glass-panel" style={{ padding: '0.4rem 0.8rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.4rem', border: '1px solid rgba(16,185,129,0.2)', backgroundColor: 'rgba(16,185,129,0.02)' }}>
                  <Sparkles size={14} style={{ color: 'var(--primary)' }} />
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>SHIELD V1.0 - SECURED</span>
                </div>
              </div>
            </header>
          );
        })()}

        {/* Dynamic content rendering */}
        {isLoading ? (
          <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <Terminal size={32} className="spin" style={{ color: 'var(--primary)' }} />
              <span>Querying local database buffers...</span>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {renderTabContent()}
          </div>
        )}
      </main>

      {/* ArmorIQ Security Hold Modal Overlay */}
      {pendingActions.length > 0 && !minimizeOverlay && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(5, 7, 10, 0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1.5rem'
        }}>
          <div className="glass-panel" style={{
            maxWidth: '500px',
            width: '100%',
            padding: '2rem',
            borderRadius: '16px',
            border: '2px solid rgba(239, 68, 68, 0.3)',
            backgroundColor: 'rgba(17, 24, 39, 0.95)',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 0 50px rgba(239, 68, 68, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  padding: '0.5rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Sparkles size={24} style={{ color: '#ef4444' }} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#f3f4f6', margin: 0 }}>🛡️ ARMORIQ SECURITY HOLD</h3>
                  <span style={{ fontSize: '0.75rem', color: '#ef4444', fontWeight: 600, letterSpacing: '0.05em' }}>M&A COMPLIANCE GATEWAY</span>
                </div>
              </div>
              
              <button 
                onClick={() => { setMinimizeOverlay(true); setActiveTab('approvals'); }}
                style={{
                  padding: '0.4rem 0.8rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.1)',
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  color: '#e5e7eb',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                Go to Dashboard
              </button>
            </div>

            <p style={{ fontSize: '0.875rem', color: '#9ca3af', lineHeight: '1.5', margin: 0 }}>
              The AI agent is attempting to execute a sensitive operation and has been placed on hold. Please review and authorize:
            </p>

            <div className="glass-panel" style={{
              padding: '1rem',
              borderRadius: '8px',
              backgroundColor: 'rgba(0, 0, 0, 0.25)',
              borderColor: 'rgba(255, 255, 255, 0.05)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem'
            }}>
              <div>
                <span style={{ fontSize: '0.7rem', color: '#9ca3af', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Action Requested</span>
                <span style={{ fontSize: '0.95rem', color: 'var(--secondary)', fontWeight: 700 }}>{pendingActions[0].tool_name}</span>
              </div>

              <div>
                <span style={{ fontSize: '0.7rem', color: '#9ca3af', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Parameters</span>
                {renderFormattedArgs(pendingActions[0].args)}
              </div>

              <div>
                <span style={{ fontSize: '0.7rem', color: '#9ca3af', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Reasoning</span>
                <span style={{ fontSize: '0.85rem', color: '#d1d5db' }}>{pendingActions[0].reasoning}</span>
              </div>
            </div>

             <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
              <button
                onClick={() => handleRejectAction(pendingActions[0].id)}
                className="btn"
                disabled={actionPendingId !== null || actionRejectingId !== null}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: '#fca5a5',
                  backgroundColor: 'rgba(239, 68, 68, 0.05)',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  cursor: (actionPendingId !== null || actionRejectingId !== null) ? 'not-allowed' : 'pointer',
                  opacity: (actionPendingId !== null || actionRejectingId !== null) ? 0.6 : 1
                }}
              >
                {actionRejectingId === pendingActions[0].id ? 'Rejecting...' : 'Reject & Abort'}
              </button>
              <button
                onClick={() => handleApproveAction(pendingActions[0].id)}
                className="btn"
                disabled={actionPendingId !== null || actionRejectingId !== null}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  borderRadius: '8px',
                  backgroundColor: '#10b981',
                  border: '1px solid #10b981',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  cursor: (actionPendingId !== null || actionRejectingId !== null) ? 'not-allowed' : 'pointer',
                  opacity: (actionPendingId !== null || actionRejectingId !== null) ? 0.6 : 1
                }}
              >
                {actionPendingId === pendingActions[0].id ? 'Approving...' : 'Approve & Resume'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
