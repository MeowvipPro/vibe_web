import { useState } from 'react'
import { Building2, Palette, Key, Shield, Bell, Copy, RefreshCw, Eye, EyeOff } from 'lucide-react'
import { cn } from '../lib/utils'

const TABS = [
  { id: 'org',    label: 'Organization', icon: Building2 },
  { id: 'theme',  label: 'Theme',        icon: Palette },
  { id: 'keys',   label: 'API Keys',     icon: Key },
  { id: 'sec',    label: 'Security',     icon: Shield },
  { id: 'notif',  label: 'Notifications',icon: Bell },
]

function Section({ title, description, children }) {
  return (
    <div className="bg-gray-900 border border-gray-700/50 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-700/50">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        {description && <p className="text-xs text-gray-500 mt-0.5">{description}</p>}
      </div>
      <div className="px-6 py-5 space-y-5">{children}</div>
    </div>
  )
}

function Field({ label, hint, children }) {
  return (
    <div className="flex items-start justify-between gap-8">
      <div className="w-48 flex-shrink-0">
        <p className="text-sm font-medium text-white">{label}</p>
        {hint && <p className="text-xs text-gray-500 mt-0.5">{hint}</p>}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  )
}

function Input({ defaultValue, type = 'text', ...props }) {
  return (
    <input
      type={type}
      defaultValue={defaultValue}
      className="w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
      {...props}
    />
  )
}

function Toggle({ defaultChecked }) {
  const [on, setOn] = useState(defaultChecked)
  return (
    <button
      onClick={() => setOn(!on)}
      className={cn(
        'relative w-10 h-6 rounded-full transition-all duration-200',
        on ? 'bg-violet-600' : 'bg-gray-700'
      )}
    >
      <span className={cn(
        'absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200',
        on ? 'translate-x-4' : 'translate-x-0'
      )} />
    </button>
  )
}

function ApiKeyRow({ name, maskedKey, created, lastUsed, toast }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="flex items-center gap-4 p-4 bg-gray-800 rounded-xl border border-gray-700/50">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white">{name}</p>
        <p className="text-xs font-mono text-gray-500 mt-0.5">
          {visible ? maskedKey.replace(/•+/, 'sk_live_xxxxxxxxxxxxxxxx') : maskedKey}
        </p>
        <p className="text-xs text-gray-600 mt-1">Created {created} · Last used {lastUsed}</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => setVisible(!visible)}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:text-white hover:bg-gray-700 transition-all"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
        <button
          onClick={() => toast({ title: 'Copied!', description: 'API key copied to clipboard.', type: 'success' })}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:text-white hover:bg-gray-700 transition-all"
        >
          <Copy className="w-4 h-4" />
        </button>
        <button
          onClick={() => toast({ title: 'Rotated', description: `${name} has been regenerated.`, type: 'success' })}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:text-amber-400 hover:bg-amber-500/10 transition-all"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

export default function Settings({ toast }) {
  const [tab, setTab] = useState('org')

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h2 className="text-2xl font-semibold text-white">Settings</h2>
        <p className="text-gray-500 text-sm mt-0.5">Manage your organization and platform preferences</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-900 border border-gray-700/50 rounded-xl p-1 w-fit">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              'flex items-center gap-2 px-3.5 py-2 text-sm rounded-lg transition-all',
              tab === id ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-gray-300'
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'org' && (
        <div className="space-y-4">
          <Section title="Organization Details" description="Basic information about your organization">
            <Field label="Organization Name" hint="Displayed across the platform">
              <Input defaultValue="Acme AI Corp" />
            </Field>
            <Field label="Domain" hint="Your primary email domain">
              <Input defaultValue="acme.ai" />
            </Field>
            <Field label="Timezone" hint="Used for scheduling and reports">
              <select defaultValue="UTC-8" className="w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:border-violet-500 transition-all">
                {['UTC-8 (Pacific)', 'UTC-5 (Eastern)', 'UTC+0 (London)', 'UTC+8 (Singapore)'].map(t => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Plan" hint="Your current subscription">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1.5 text-sm bg-violet-600/20 text-violet-300 border border-violet-500/20 rounded-lg font-medium">Enterprise</span>
                <span className="text-xs text-gray-500">8 / 50 seats used</span>
              </div>
            </Field>
          </Section>
          <div className="flex justify-end">
            <button
              onClick={() => toast({ title: 'Settings saved', description: 'Organization details updated.', type: 'success' })}
              className="px-5 py-2 text-sm bg-violet-600 hover:bg-violet-500 text-white rounded-lg font-medium transition-all"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}

      {tab === 'theme' && (
        <Section title="Appearance" description="Customize the look and feel of the portal">
          <Field label="Color Theme" hint="Interface color mode">
            <div className="flex gap-3">
              {['Dark', 'Light', 'System'].map(t => (
                <button
                  key={t}
                  onClick={() => toast({ title: `Theme: ${t}`, description: 'Theme switching is a UI demo.', type: 'info' })}
                  className={cn(
                    'px-4 py-2 text-sm rounded-lg border transition-all',
                    t === 'Dark'
                      ? 'bg-gray-800 border-violet-500 text-white'
                      : 'border-gray-700/50 text-gray-500 hover:text-gray-300'
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Accent Color" hint="Primary brand color">
            <div className="flex gap-2">
              {['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#f43f5e'].map(c => (
                <button
                  key={c}
                  style={{ background: c }}
                  className="w-8 h-8 rounded-full ring-2 ring-offset-2 ring-offset-gray-900 first:ring-white transition-all hover:scale-110"
                />
              ))}
            </div>
          </Field>
          <Field label="Language" hint="Interface language">
            <select className="w-48 px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:border-violet-500 transition-all">
              {['English (US)', 'English (UK)', 'Japanese', 'Korean', 'German'].map(l => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </Field>
        </Section>
      )}

      {tab === 'keys' && (
        <div className="space-y-4">
          <Section title="API Keys" description="Manage API keys for programmatic access">
            <ApiKeyRow name="Production API Key" maskedKey="sk-prod-••••••••••••••••3f9a" created="Jan 1, 2026" lastUsed="Jun 28, 2026" toast={toast} />
            <ApiKeyRow name="Development API Key" maskedKey="sk-dev-••••••••••••••••8b2c" created="Mar 15, 2026" lastUsed="Jun 27, 2026" toast={toast} />
          </Section>
          <button
            onClick={() => toast({ title: 'New key created', description: 'Your new API key has been generated.', type: 'success' })}
            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-300 bg-gray-800 border border-gray-700/50 hover:border-violet-500/50 rounded-lg transition-all"
          >
            <Key className="w-4 h-4" /> Generate New Key
          </button>
        </div>
      )}

      {tab === 'sec' && (
        <Section title="Security" description="Protect your organization with enhanced security settings">
          <Field label="Two-Factor Auth" hint="Require 2FA for all members">
            <Toggle defaultChecked={true} />
          </Field>
          <Field label="SSO" hint="Single Sign-On via SAML/OIDC">
            <Toggle defaultChecked={false} />
          </Field>
          <Field label="Session Timeout" hint="Auto-logout after inactivity">
            <select className="w-48 px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:border-violet-500 transition-all">
              {['30 minutes', '1 hour', '4 hours', '8 hours', '24 hours'].map(t => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="IP Allowlist" hint="Restrict access by IP (leave blank for all)">
            <Input placeholder="e.g. 203.0.113.0/24" />
          </Field>
        </Section>
      )}

      {tab === 'notif' && (
        <Section title="Notifications" description="Configure alerts and notification preferences">
          {[
            { label: 'Deployment Alerts',    hint: 'Notify on deployment success/failure', on: true },
            { label: 'Cost Alerts',          hint: 'Alert when cost threshold exceeded',   on: true },
            { label: 'Error Rate Alerts',    hint: 'Alert when error rate spikes',         on: true },
            { label: 'New User Sign-ups',    hint: 'Notify when new user joins',           on: false },
            { label: 'Weekly Digest',        hint: 'Weekly usage summary by email',        on: true },
          ].map(({ label, hint, on }) => (
            <Field key={label} label={label} hint={hint}>
              <Toggle defaultChecked={on} />
            </Field>
          ))}
          <Field label="Cost Alert Threshold" hint="USD amount that triggers an alert">
            <div className="flex items-center gap-2 w-40">
              <span className="text-gray-500 text-sm">$</span>
              <Input defaultValue="100" type="number" />
            </div>
          </Field>
        </Section>
      )}
    </div>
  )
}
