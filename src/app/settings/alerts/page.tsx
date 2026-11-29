'use client'

import { useState, useEffect } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { Check, X, Loader2, Bell, BellOff } from 'lucide-react'

export default function AlertSettingsPage() {
  const [settings, setSettings] = useState({
    cpu_threshold: 95,
    ram_threshold: 95,
    disk_threshold: 95,
    alert_interval_seconds: 60,
    alerts_enabled: true,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    let cancelled = false

    const loadSettings = async () => {
      try {
        const response = await fetch('/api/settings/alerts')
        const data = await response.json()

        if (data.settings && !cancelled) {
          setSettings({
            cpu_threshold: data.settings.cpu_threshold,
            ram_threshold: data.settings.ram_threshold,
            disk_threshold: data.settings.disk_threshold,
            alert_interval_seconds: data.settings.alert_interval_seconds,
            alerts_enabled: data.settings.alerts_enabled,
          })
        }
      } catch (error) {
        console.error('Error loading alert settings:', error)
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
      const response = await fetch('/api/settings/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to save alert settings')
      }

      setMessage({ type: 'success', text: 'Alert settings saved successfully' })
    } catch (error: unknown) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Failed to save alert settings' })
    } finally {
      setSaving(false)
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
          <h1 className="text-2xl font-bold text-white mb-2">Alert Settings</h1>
          <p className="text-slate-400">Configure thresholds and intervals for VPS resource alerts</p>
        </div>

        <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
          <form onSubmit={handleSave} className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
              <div className="flex items-center">
                {settings.alerts_enabled ? (
                  <Bell className="w-6 h-6 text-blue-400 mr-3" />
                ) : (
                  <BellOff className="w-6 h-6 text-slate-400 mr-3" />
                )}
                <div>
                  <p className="text-white font-medium">Enable Alerts</p>
                  <p className="text-slate-400 text-sm">
                    {settings.alerts_enabled 
                      ? 'Alerts are currently enabled' 
                      : 'Alerts are currently disabled'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettings(prev => ({ ...prev, alerts_enabled: !prev.alerts_enabled }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.alerts_enabled ? 'bg-blue-600' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.alerts_enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label htmlFor="cpu_threshold" className="block text-sm font-medium text-slate-300 mb-2">
                  CPU Threshold (%)
                </label>
                <input
                  id="cpu_threshold"
                  type="number"
                  min="0"
                  max="100"
                  value={settings.cpu_threshold}
                  onChange={(e) => setSettings(prev => ({ ...prev, cpu_threshold: parseInt(e.target.value) }))}
                  required
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
                <p className="text-slate-500 text-xs mt-1">
                  Alert when CPU usage exceeds this value
                </p>
              </div>

              <div>
                <label htmlFor="ram_threshold" className="block text-sm font-medium text-slate-300 mb-2">
                  RAM Threshold (%)
                </label>
                <input
                  id="ram_threshold"
                  type="number"
                  min="0"
                  max="100"
                  value={settings.ram_threshold}
                  onChange={(e) => setSettings(prev => ({ ...prev, ram_threshold: parseInt(e.target.value) }))}
                  required
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
                <p className="text-slate-500 text-xs mt-1">
                  Alert when RAM usage exceeds this value
                </p>
              </div>

              <div>
                <label htmlFor="disk_threshold" className="block text-sm font-medium text-slate-300 mb-2">
                  Disk Threshold (%)
                </label>
                <input
                  id="disk_threshold"
                  type="number"
                  min="0"
                  max="100"
                  value={settings.disk_threshold}
                  onChange={(e) => setSettings(prev => ({ ...prev, disk_threshold: parseInt(e.target.value) }))}
                  required
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
                <p className="text-slate-500 text-xs mt-1">
                  Alert when disk usage exceeds this value
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="alert_interval_seconds" className="block text-sm font-medium text-slate-300 mb-2">
                Alert Interval (seconds)
              </label>
              <input
                id="alert_interval_seconds"
                type="number"
                min="30"
                value={settings.alert_interval_seconds}
                onChange={(e) => setSettings(prev => ({ ...prev, alert_interval_seconds: parseInt(e.target.value) }))}
                required
                className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
              <p className="text-slate-500 text-xs mt-1">
                How often to repeat alerts while the condition remains critical (minimum: 30 seconds)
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

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {saving ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Alert Settings'
              )}
            </button>
          </form>
        </div>

        <div className="mt-6 bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">How Alerts Work</h3>
          <div className="space-y-3 text-sm text-slate-300">
            <div className="flex items-start">
              <div className="w-2 h-2 rounded-full bg-blue-400 mt-2 mr-3 flex-shrink-0" />
              <p>When CPU, RAM, or Disk usage exceeds the configured threshold, an alert is triggered</p>
            </div>
            <div className="flex items-start">
              <div className="w-2 h-2 rounded-full bg-blue-400 mt-2 mr-3 flex-shrink-0" />
              <p>Alerts repeat every {settings.alert_interval_seconds} seconds while the condition remains critical</p>
            </div>
            <div className="flex items-start">
              <div className="w-2 h-2 rounded-full bg-blue-400 mt-2 mr-3 flex-shrink-0" />
              <p>When multiple resources on the same VPS are critical, one combined email is sent</p>
            </div>
            <div className="flex items-start">
              <div className="w-2 h-2 rounded-full bg-blue-400 mt-2 mr-3 flex-shrink-0" />
              <p>When multiple VPS are critical, one combined email containing all critical VPS is sent</p>
            </div>
            <div className="flex items-start">
              <div className="w-2 h-2 rounded-full bg-green-400 mt-2 mr-3 flex-shrink-0" />
              <p>Alerts automatically stop when the resource drops below the threshold</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
