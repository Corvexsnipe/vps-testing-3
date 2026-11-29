'use client'

import { useState, useEffect } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { Mail, Check, X, Loader2 } from 'lucide-react'

export default function SMTPSettingsPage() {
  const [settings, setSettings] = useState({
    smtp_host: '',
    smtp_port: '587',
    smtp_username: '',
    smtp_password: '',
    smtp_security: 'tls',
    from_name: 'Caspian Host',
    from_email: 'no-reply@caspian.host',
    alert_recipient: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    let cancelled = false

    const loadSettings = async () => {
      try {
        const response = await fetch('/api/settings/smtp')
        const data = await response.json()

        if (data.settings && !cancelled) {
          setSettings({
            smtp_host: data.settings.smtp_host,
            smtp_port: String(data.settings.smtp_port),
            smtp_username: data.settings.smtp_username,
            smtp_password: '',
            smtp_security: data.settings.smtp_security,
            from_name: data.settings.from_name,
            from_email: data.settings.from_email,
            alert_recipient: data.settings.alert_recipient,
          })
        }
      } catch (error) {
        console.error('Error loading SMTP settings:', error)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadSettings()

    return () => {
      cancelled = true
    }
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    try {
      const response = await fetch('/api/settings/smtp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to save SMTP settings')
      }

      setMessage({ type: 'success', text: 'SMTP settings saved successfully' })
      setSettings(prev => ({ ...prev, smtp_password: '' }))
    } catch (error: unknown) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Failed to save SMTP settings' })
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    setTesting(true)
    setMessage(null)

    try {
      const response = await fetch('/api/settings/test-smtp', {
        method: 'POST',
      })

      const data = await response.json()

      if (data.success) {
        setMessage({ type: 'success', text: 'Test email sent successfully!' })
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to send test email' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Failed to send test email' })
    } finally {
      setTesting(false)
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white mb-2">SMTP Settings</h1>
          <p className="text-slate-400">Configure email settings for alert notifications</p>
        </div>

        <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="smtp_host" className="block text-sm font-medium text-slate-300 mb-2">
                  SMTP Host *
                </label>
                <input
                  id="smtp_host"
                  type="text"
                  value={settings.smtp_host}
                  onChange={(e) => setSettings(prev => ({ ...prev, smtp_host: e.target.value }))}
                  required
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="smtp.gmail.com"
                />
              </div>

              <div>
                <label htmlFor="smtp_port" className="block text-sm font-medium text-slate-300 mb-2">
                  SMTP Port *
                </label>
                <input
                  id="smtp_port"
                  type="text"
                  value={settings.smtp_port}
                  onChange={(e) => setSettings(prev => ({ ...prev, smtp_port: e.target.value }))}
                  required
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="587"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="smtp_username" className="block text-sm font-medium text-slate-300 mb-2">
                  SMTP Username *
                </label>
                <input
                  id="smtp_username"
                  type="text"
                  value={settings.smtp_username}
                  onChange={(e) => setSettings(prev => ({ ...prev, smtp_username: e.target.value }))}
                  required
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="your-email@gmail.com"
                />
              </div>

              <div>
                <label htmlFor="smtp_password" className="block text-sm font-medium text-slate-300 mb-2">
                  SMTP Password *
                </label>
                <input
                  id="smtp_password"
                  type="password"
                  value={settings.smtp_password}
                  onChange={(e) => setSettings(prev => ({ ...prev, smtp_password: e.target.value }))}
                  required={!settings.smtp_host}
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="••••••••"
                />
                <p className="text-slate-500 text-xs mt-1">
                  Leave empty to keep existing password
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="smtp_security" className="block text-sm font-medium text-slate-300 mb-2">
                Security *
              </label>
              <select
                id="smtp_security"
                value={settings.smtp_security}
                onChange={(e) => setSettings(prev => ({ ...prev, smtp_security: e.target.value }))}
                required
                className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              >
                <option value="none">None</option>
                <option value="tls">TLS</option>
                <option value="ssl">SSL</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="from_name" className="block text-sm font-medium text-slate-300 mb-2">
                  From Name *
                </label>
                <input
                  id="from_name"
                  type="text"
                  value={settings.from_name}
                  onChange={(e) => setSettings(prev => ({ ...prev, from_name: e.target.value }))}
                  required
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="Caspian Host"
                />
              </div>

              <div>
                <label htmlFor="from_email" className="block text-sm font-medium text-slate-300 mb-2">
                  From Email *
                </label>
                <input
                  id="from_email"
                  type="email"
                  value={settings.from_email}
                  onChange={(e) => setSettings(prev => ({ ...prev, from_email: e.target.value }))}
                  required
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="no-reply@caspian.host"
                />
              </div>
            </div>

            <div>
              <label htmlFor="alert_recipient" className="block text-sm font-medium text-slate-300 mb-2">
                Alert Recipient *
              </label>
              <input
                id="alert_recipient"
                type="email"
                value={settings.alert_recipient}
                onChange={(e) => setSettings(prev => ({ ...prev, alert_recipient: e.target.value }))}
                required
                className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                placeholder="alerts@example.com"
              />
              <p className="text-slate-500 text-xs mt-1">
                Email address where alert notifications will be sent
              </p>
            </div>

            {message && (
              <div className={`flex items-center p-4 rounded-lg ${
                message.type === 'success' 
                  ? 'bg-green-500/10 border border-green-500/50 text-green-400' 
                  : 'bg-red-500/10 border border-red-500/50 text-red-400'
              }`}>
                {message.type === 'success' ? (
                  <Check className="w-5 h-5 mr-3" />
                ) : (
                  <X className="w-5 h-5 mr-3" />
                )}
                {message.text}
              </div>
            )}

            <div className="flex space-x-4">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save SMTP Settings'
                )}
              </button>

              <button
                type="button"
                onClick={handleTest}
                disabled={testing}
                className="flex-1 py-3 px-4 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {testing ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <Mail className="w-5 h-5 mr-2" />
                    Test SMTP
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="mt-6 bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Common SMTP Providers</h3>
          <div className="space-y-3 text-sm">
            <div className="p-3 bg-slate-900/50 rounded-lg">
              <p className="text-white font-medium">Gmail</p>
              <p className="text-slate-400">Host: smtp.gmail.com | Port: 587 | Security: TLS</p>
            </div>
            <div className="p-3 bg-slate-900/50 rounded-lg">
              <p className="text-white font-medium">Outlook</p>
              <p className="text-slate-400">Host: smtp-mail.outlook.com | Port: 587 | Security: TLS</p>
            </div>
            <div className="p-3 bg-slate-900/50 rounded-lg">
              <p className="text-white font-medium">SendGrid</p>
              <p className="text-slate-400">Host: smtp.sendgrid.net | Port: 587 | Security: TLS</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
