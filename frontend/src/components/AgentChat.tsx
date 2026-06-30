import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, RefreshCw, ChevronDown, ChevronUp, Terminal } from 'lucide-react';

export interface ChatMessage {
  sender: 'user' | 'agent';
  text: string;
  timestamp: Date;
  logs?: any[];
}

interface AgentChatProps {
  onSendMessage: (msg: string) => Promise<{ response: string; logs: any[] }>;
  agentStatus: 'idle' | 'thinking' | 'executing';
  setAgentStatus: (status: 'idle' | 'thinking' | 'executing') => void;
  onRefreshData: () => void;
  capturedPlan: any;
}

export const AgentChat: React.FC<AgentChatProps> = ({
  onSendMessage,
  agentStatus,
  setAgentStatus,
  onRefreshData,
  capturedPlan
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: 'agent',
      text: "Hello! I am FinanceGuard AI, your autonomous security analyst. I can scan your SQLite database to categorize pending transactions, check budget alerts, find unusual spending, and compile financial reports. \n\nWhat would you like me to audit today?",
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [expandedLogs, setExpandedLogs] = useState<Record<number, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, agentStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || agentStatus !== 'idle') return;

    const userText = inputText;
    setInputText('');
    setMessages(prev => [...prev, { sender: 'user', text: userText, timestamp: new Date() }]);
    setAgentStatus('thinking');

    try {
      const result = await onSendMessage(userText);
      setMessages(prev => [...prev, {
        sender: 'agent',
        text: result.response,
        timestamp: new Date(),
        logs: result.logs
      }]);
      // Trigger a reload of transactions/alerts/budgets in parent
      onRefreshData();
    } catch (err) {
      setMessages(prev => [...prev, {
        sender: 'agent',
        text: "Sorry, I encountered an error while communicating with my cognitive orchestrator. Please make sure the backend is running.",
        timestamp: new Date()
      }]);
    } finally {
      setAgentStatus('idle');
    }
  };

  const handleQuickCommand = (command: string) => {
    if (agentStatus !== 'idle') return;
    setInputText(command);
  };

  const toggleLog = (msgIndex: number) => {
    setExpandedLogs(prev => ({ ...prev, [msgIndex]: !prev[msgIndex] }));
  };

  return (
    <div className="glass-panel" style={{
      width: '380px',
      height: '100%',
      borderRadius: '0',
      borderRight: 'none',
      borderTop: 'none',
      borderBottom: 'none',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      zIndex: 10
    }}>
      {/* Header */}
      <div style={{
        padding: '1.25rem',
        borderBottom: '1px solid var(--card-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: 'rgba(255, 255, 255, 0.01)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Sparkles size={18} style={{ color: 'var(--primary)' }} />
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Security Analyst</h3>
        </div>
        {agentStatus !== 'idle' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <RefreshCw size={14} className="spin" style={{ color: 'var(--warning)', animation: 'spin 1.5s linear infinite' }} />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Reasoning...</span>
          </div>
        )}
      </div>

      {/* Authorized Plan Card */}
      {capturedPlan && (
        <div style={{
          margin: '0.75rem 1.25rem 0 1.25rem',
          padding: '1rem',
          borderRadius: '12px',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          backgroundColor: 'rgba(16, 185, 129, 0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem',
          boxShadow: 'inset 0 0 12px rgba(16, 185, 129, 0.02)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Terminal size={14} style={{ color: 'var(--primary)' }} />
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Authorized Plan</span>
            </div>
            <span style={{
              fontSize: '0.65rem',
              fontWeight: 800,
              padding: '0.15rem 0.4rem',
              borderRadius: '4px',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              color: 'var(--primary)',
              textTransform: 'uppercase',
              border: '1px solid rgba(16, 185, 129, 0.2)'
            }}>
              {capturedPlan.status || 'authorized'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>User Request:</span>
            <span style={{ fontSize: '0.8rem', color: '#f3f4f6', fontWeight: 500 }}>"{capturedPlan.user_request}"</span>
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
                    let color = '#9ca3af'; // gray
                    let textStyle: React.CSSProperties = { color: '#9ca3af' };

                    if (sp.status === 'completed') {
                      icon = '✔';
                      color = '#10b981'; // emerald
                      textStyle = { color: '#10b981' };
                    } else if (sp.status === 'blocked' || sp.status === 'waiting_approval') {
                      icon = '⏸';
                      color = '#f59e0b'; // amber
                      label = 'Waiting for Approval';
                      textStyle = { color: '#f59e0b', fontWeight: 'bold' };
                    } else if (sp.status === 'executing') {
                      icon = '🔄';
                      color = '#3b82f6'; // blue
                      textStyle = { color: '#3b82f6' };
                    } else if (sp.status === 'rejected' || sp.status === 'failed') {
                      icon = '✖';
                      color = '#ef4444'; // rose
                      textStyle = { color: '#ef4444' };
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
                    backgroundColor: 'rgba(16, 185, 129, 0.08)',
                    border: '1px solid rgba(16, 185, 129, 0.15)',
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
            borderTop: '1px dashed rgba(255, 255, 255, 0.06)',
            paddingTop: '0.4rem',
            marginTop: '0.2rem'
          }}>
            <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
              HASH: <span style={{ color: '#d1d5db' }}>{capturedPlan.plan_hash}</span>
            </span>
            <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>
              {new Date(capturedPlan.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      )}

      {/* Messages */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem'
      }}>
        {messages.map((msg, index) => {
          const isAgent = msg.sender === 'agent';
          return (
            <div key={index} style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: isAgent ? 'flex-start' : 'flex-end',
              gap: '0.4rem',
              maxWidth: '90%',
              alignSelf: isAgent ? 'flex-start' : 'flex-end'
            }}>
              {/* Bubble */}
              <div className="glass-panel" style={{
                padding: '0.85rem 1.1rem',
                borderRadius: isAgent ? '16px 16px 16px 4px' : '16px 16px 4px 16px',
                border: '1px solid',
                borderColor: isAgent ? 'var(--card-border)' : 'rgba(16, 185, 129, 0.2)',
                backgroundColor: isAgent ? 'rgba(255, 255, 255, 0.02)' : 'rgba(16, 185, 129, 0.06)',
                boxShadow: isAgent ? 'none' : '0 4px 12px rgba(16, 185, 129, 0.05)'
              }}>
                <p style={{
                  fontSize: '0.875rem',
                  whiteSpace: 'pre-wrap',
                  lineHeight: '1.45',
                  color: isAgent ? 'var(--text-primary)' : '#e2e8f0'
                }}>
                  {msg.text}
                </p>
              </div>

              {/* Tool Execution Logs Accordion */}
              {isAgent && msg.logs && msg.logs.length > 0 && (
                <div style={{ width: '100%', marginTop: '0.25rem' }}>
                  <button
                    onClick={() => toggleLog(index)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: '0.2rem 0'
                    }}
                  >
                    <Terminal size={12} />
                    <span>
                      {expandedLogs[index] ? 'Hide Tool Execution Chain' : `Show Execution Chain (${msg.logs.length})`}
                    </span>
                    {expandedLogs[index] ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>
                  
                  {expandedLogs[index] && (
                    <div className="glass-panel" style={{
                      marginTop: '0.5rem',
                      padding: '0.6rem',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(8, 11, 17, 0.8)',
                      borderColor: 'var(--card-border)',
                      fontSize: '0.75rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem',
                      maxHeight: '200px',
                      overflowY: 'auto'
                    }}>
                      {msg.logs.map((log, lIdx) => (
                        <div key={lIdx} style={{ borderBottom: lIdx < msg.logs!.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none', paddingBottom: '0.4rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--secondary)', fontWeight: 600 }}>
                            <span>⚙️ {log.action}</span>
                            <span style={{ color: 'var(--text-muted)' }}>{new Date(log.timestamp).toLocaleTimeString()}</span>
                          </div>
                          <p style={{ color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                            <strong>Reason:</strong> {log.reasoning}
                          </p>
                          <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginTop: '0.1rem', wordBreak: 'break-all' }}>
                            <strong>Details:</strong> {log.details}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Timestamp */}
              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', margin: '0 0.4rem' }}>
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          );
        })}

        {/* Loading state */}
        {agentStatus !== 'idle' && (
          <div style={{ display: 'flex', gap: '0.5rem', alignSelf: 'flex-start', maxWidth: '80%' }}>
            <div className="glass-panel" style={{
              padding: '0.85rem 1.1rem',
              borderRadius: '16px 16px 16px 4px',
              backgroundColor: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid var(--card-border)'
            }}>
              <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                <span className="dot" style={{ width: '6px', height: '6px', backgroundColor: 'var(--text-secondary)', borderRadius: '50%', animation: 'pulse-border 1s infinite alternate' }} />
                <span className="dot" style={{ width: '6px', height: '6px', backgroundColor: 'var(--text-secondary)', borderRadius: '50%', animation: 'pulse-border 1s infinite alternate 0.2s' }} />
                <span className="dot" style={{ width: '6px', height: '6px', backgroundColor: 'var(--text-secondary)', borderRadius: '50%', animation: 'pulse-border 1s infinite alternate 0.4s' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Actions Bar */}
      <div className="no-scrollbar" style={{
        padding: '0.5rem 1rem',
        borderTop: '1px solid var(--card-border)',
        display: 'flex',
        gap: '0.5rem',
        overflowX: 'auto',
        whiteSpace: 'nowrap',
        backgroundColor: 'rgba(8, 11, 17, 0.3)'
      }}>
        <button
          onClick={() => handleQuickCommand("Run auto-categorization on my pending transactions")}
          disabled={agentStatus !== 'idle'}
          className="btn btn-secondary"
          style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', borderRadius: '6px' }}
        >
          🧹 Categorize Bank Records
        </button>
        <button
          onClick={() => handleQuickCommand("Examine my transactions and warn me about unusual spending")}
          disabled={agentStatus !== 'idle'}
          className="btn btn-secondary"
          style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', borderRadius: '6px' }}
        >
          🚨 Detect Fraud/Anomalies
        </button>
        <button
          onClick={() => handleQuickCommand("Generate a monthly spending report with recommendations")}
          disabled={agentStatus !== 'idle'}
          className="btn btn-secondary"
          style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', borderRadius: '6px' }}
        >
          📊 Get Spending Report
        </button>
        <button
          onClick={() => handleQuickCommand("Audit my budget limits and tell me where I stand")}
          disabled={agentStatus !== 'idle'}
          className="btn btn-secondary"
          style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', borderRadius: '6px' }}
        >
          💰 Review Budgets
        </button>
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} style={{
        padding: '1.25rem',
        borderTop: '1px solid var(--card-border)',
        display: 'flex',
        gap: '0.75rem',
        backgroundColor: 'rgba(8, 11, 17, 0.6)'
      }}>
        <input
          type="text"
          className="form-control"
          style={{ flex: 1, borderRadius: '8px', fontSize: '0.85rem' }}
          placeholder={agentStatus === 'idle' ? "Instruct FinanceGuard..." : "Thinking..."}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={agentStatus !== 'idle'}
        />
        <button
          type="submit"
          disabled={!inputText.trim() || agentStatus !== 'idle'}
          className="btn btn-primary"
          style={{ padding: '0.6rem', borderRadius: '8px' }}
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};

// Add standard spinning keyframe style injection in CSS inside index.css or direct style tag
const style = document.createElement('style');
style.innerHTML = `
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  .spin {
    animation: spin 1s linear infinite;
  }
`;
document.head.appendChild(style);
