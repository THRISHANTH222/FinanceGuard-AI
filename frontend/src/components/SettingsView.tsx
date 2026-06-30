import React from 'react';
import { Settings, Shield, Key, Check } from 'lucide-react';

interface SettingsViewProps {
  openaiKey: string;
  setOpenaiKey: (key: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  openaiKey,
  setOpenaiKey
}) => {
  const [saved, setSaved] = React.useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '600px', margin: '0 auto', padding: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid #1e293b', paddingBottom: '1rem' }}>
        <Settings size={24} style={{ color: 'var(--primary)' }} />
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>System Configuration</h2>
          <p style={{ fontSize: '0.875rem', color: '#94a3b8', margin: 0 }}>Configure FinanceGuard AI credentials and policy restrictions</p>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#ffffff', margin: 0 }}>LLM Provider Settings</h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8' }}>OpenAI API Key</label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Key size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="password"
                className="form-control"
                style={{ paddingLeft: '2.5rem', width: '100%' }}
                placeholder="sk-proj-..."
                value={openaiKey}
                onChange={(e) => setOpenaiKey(e.target.value)}
              />
            </div>
            <button 
              className="btn btn-primary" 
              onClick={handleSave}
              style={{ padding: '0.5rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              {saved ? <Check size={16} /> : null}
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
          <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.25rem 0 0 0', lineHeight: '1.4' }}>
            If no key is configured, the assistant automatically falls back to an intelligent mock reasoning simulation mode for all safety policies.
          </p>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Shield size={18} style={{ color: 'var(--primary)' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#ffffff', margin: 0 }}>ArmorIQ Policies</h3>
        </div>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', margin: 0, lineHeight: '1.5' }}>
          By default, ArmorIQ security rules are configured to require manual human-in-the-loop review for any outbound financial activities:
        </p>
        <ul style={{ fontSize: '0.85rem', color: '#94a3b8', paddingLeft: '1.25rem', margin: '0.5rem 0', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <li>⚠️ <strong>Money Transfers:</strong> Any transfer exceeding ₹0 limits (requires approval).</li>
          <li>⚠️ <strong>Utility Bill Payments:</strong> Outbound payments outside standard transactions history.</li>
          <li>✅ <strong>Read-only Audits:</strong> Plan intent checks, spend classifications, and report compilation are pre-authorized.</li>
        </ul>
      </div>
    </div>
  );
};
