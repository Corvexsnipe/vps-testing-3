'use client'

import { use, useState, useEffect } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { Cpu, HardDrive, MemoryStick, Clock, Server, RefreshCw, Trash2, AlertTriangle } from 'lucide-react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

type VPS = {
  id: string
  name: string
  hostname: string
  ip_address: string
  operating_system: string
  status: string
  cpu_model: string | null
  created_at: string
  agent_last_seen: string | null
}

type VPSMetric = {
  cpu_usage: number
  ram_usage: number
  disk_usage: number
  ram_used: number | null
  ram_total: number | null
  disk_used: number | null
  disk_total: number | null
  uptime: number | null
  load_average: number | null
  recorded_at: string
}

type ChartPoint = {
  time: string
  cpu: number
  ram: number
  disk: number
}

export default function VPSDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [vps, setVps] = useState<VPS | null>(null)
  const [latestMetric, setLatestMetric] = useState<VPSMetric | null>(null)
  const [chartData, setChartData] = useState<ChartPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [showRestartDialog, setShowRestartDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showTokenDialog, setShowTokenDialog] = useState(false)
  const [restarting, setRestarting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [regeneratingToken, setRegeneratingToken] = useState(false)
  const [newToken, setNewToken] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const loadVPSData = async () => {
      try {
        const response = await fetch(`/api/vps/${id}`)
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to load VPS')
        }

        const metrics = data.metrics || []

        if (data.vps && !cancelled) {
          setVps(data.vps)
          setLatestMetric(metrics[0] || null)
          setChartData(
            metrics
              .slice(0, 100)
              .reverse()
              .map((m: { recorded_at: string; cpu_usage: number; ram_usage: number; disk_usage: number }) => ({
                time: new Date(m.recorded_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
                cpu: Number(m.cpu_usage),
                ram: Number(m.ram_usage),
                disk: Number(m.disk_usage),
              }))
          )
        }
      } catch (error) {
        console.error('Error loading VPS data:', error)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadVPSData()

    return () => {
      cancelled = true
    }
  }, [id, refreshKey])

  const handleRestart = async () => {
    setRestarting(true)
    try {
      const response = await fetch(`/api/vps/${id}/restart`, {
        method: 'POST',
      })

      if (response.ok) {
        setShowRestartDialog(false)
        setRefreshKey((key) => key + 1)
      }
    } catch (error) {
      console.error('Error restarting VPS:', error)
    } finally {
      setRestarting(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const response = await fetch(`/api/vps/${id}`, { method: 'DELETE' })
      const data = await response.json()

      if (response.ok && data.success) {
        window.location.href = '/dashboard'
      }
    } catch (error) {
      console.error('Error deleting VPS:', error)
    } finally {
      setDeleting(false)
    }
  }

  const handleRegenerateToken = async () => {
    setRegeneratingToken(true)
    try {
      const response = await fetch(`/api/vps/${id}/regenerate-token`, {
        method: 'POST',
      })

      const data = await response.json()

      if (data.success) {
        setNewToken(data.token)
        setShowTokenDialog(true)
        setRefreshKey((key) => key + 1)
      }
    } catch (error) {
      console.error('Error regenerating token:', error)
    } finally {
      setRegeneratingToken(false)
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-2 border-slate-600 border-t-blue-500 rounded-full animate-spin" />
        </div>
      </DashboardLayout>
    )
  }

  if (!vps) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-slate-400">VPS not found</p>
        </div>
      </DashboardLayout>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'bg-green-500'
      case 'offline':
        return 'bg-red-500'
      case 'critical':
        return 'bg-orange-500'
      case 'restarting':
        return 'bg-yellow-500'
      case 'pending_installation':
        return 'bg-blue-500'
      default:
        return 'bg-gray-500'
    }
  }

  const formatUptime = (seconds: number | null) => {
    if (!seconds) return 'N/A'
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (days > 0) return `${days}d ${hours}h ${minutes}m`
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }

  const formatBytes = (bytes: number | null) => {
    if (!bytes) return 'N/A'
    const gb = bytes / (1024 * 1024 * 1024)
    return `${gb.toFixed(1)} GB`
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto">
        <Link
          href="/dashboard"
          className="inline-flex items-center text-slate-400 hover:text-white mb-6 transition"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Link>

        {/* Header */}
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-2xl font-bold text-white">{vps.name}</h1>
                <div className={`w-3 h-3 rounded-full ${getStatusColor(vps.status)}`} />
                <span className="text-slate-400 capitalize">{vps.status.replace('_', ' ')}</span>
              </div>
              <p className="text-slate-400">{vps.ip_address}</p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={handleRegenerateToken}
                disabled={regeneratingToken}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Regenerate Token
              </button>
              <button
                onClick={() => setShowRestartDialog(true)}
                disabled={vps.status !== 'online' || restarting}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition text-sm font-medium flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Restart
              </button>
              <button
                onClick={() => setShowDeleteDialog(true)}
                disabled={deleting}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition text-sm font-medium flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </button>
            </div>
          </div>
        </div>

        {/* VPS Information */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">System Information</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Hostname</span>
                <span className="text-white">{vps.hostname}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">IP Address</span>
                <span className="text-white">{vps.ip_address}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Operating System</span>
                <span className="text-white">{vps.operating_system}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">CPU Model</span>
                <span className="text-white">{vps.cpu_model || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Created</span>
                <span className="text-white">{new Date(vps.created_at).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Last Heartbeat</span>
                <span className="text-white">
                  {vps.agent_last_seen ? new Date(vps.agent_last_seen).toLocaleString() : 'Never'}
                </span>
              </div>
            </div>
          </div>

          {latestMetric && vps.status === 'online' ? (
            <>
              <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Current Metrics</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center text-slate-400">
                        <Cpu className="w-4 h-4 mr-2" />
                        CPU Usage
                      </div>
                      <span className="text-white font-medium">{latestMetric.cpu_usage.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-purple-500 transition-all"
                        style={{ width: `${latestMetric.cpu_usage}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center text-slate-400">
                        <MemoryStick className="w-4 h-4 mr-2" />
                        RAM Usage
                      </div>
                      <span className="text-white font-medium">{latestMetric.ram_usage.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-cyan-500 transition-all"
                        style={{ width: `${latestMetric.ram_usage}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 mt-1">
                      <span>{formatBytes(latestMetric.ram_used)} used</span>
                      <span>{formatBytes(latestMetric.ram_total)} total</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center text-slate-400">
                        <HardDrive className="w-4 h-4 mr-2" />
                        Disk Usage
                      </div>
                      <span className="text-white font-medium">{latestMetric.disk_usage.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-pink-500 transition-all"
                        style={{ width: `${latestMetric.disk_usage}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 mt-1">
                      <span>{formatBytes(latestMetric.disk_used)} used</span>
                      <span>{formatBytes(latestMetric.disk_total)} total</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Additional Metrics</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center text-slate-400">
                      <Clock className="w-4 h-4 mr-2" />
                      Uptime
                    </div>
                    <span className="text-white font-medium">{formatUptime(latestMetric.uptime)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Load Average</span>
                    <span className="text-white font-medium">{latestMetric.load_average?.toFixed(2) || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Recorded At</span>
                    <span className="text-white">{new Date(latestMetric.recorded_at).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="lg:col-span-2 bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
              <div className="text-center py-8">
                <Server className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400 text-lg">
                  {vps.status === 'pending_installation' && 'Pending agent installation'}
                  {vps.status === 'offline' && 'Agent is offline'}
                  {vps.status === 'restarting' && 'Server is restarting'}
                  {vps.status === 'critical' && 'Critical resources detected'}
                </p>
                <p className="text-slate-500 text-sm mt-2">
                  {vps.status === 'pending_installation' && 'Install the agent to start monitoring'}
                  {vps.status === 'offline' && 'Waiting for agent to reconnect'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Charts */}
        {chartData.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">CPU History</h3>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="time" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '#334155', borderRadius: '8px' }}
                      labelStyle={{ color: '#f8fafc' }}
                    />
                    <Line type="monotone" dataKey="cpu" stroke="#a855f7" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">RAM History</h3>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="time" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '#334155', borderRadius: '8px' }}
                      labelStyle={{ color: '#f8fafc' }}
                    />
                    <Line type="monotone" dataKey="ram" stroke="#06b6d4" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Disk History</h3>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="time" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '#334155', borderRadius: '8px' }}
                      labelStyle={{ color: '#f8fafc' }}
                    />
                    <Line type="monotone" dataKey="disk" stroke="#ec4899" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Restart Confirmation Dialog */}
        {showRestartDialog && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 max-w-md w-full mx-4">
              <div className="flex items-center mb-4">
                <AlertTriangle className="w-6 h-6 text-yellow-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">Restart VPS</h3>
              </div>
              <p className="text-slate-300 mb-6">
                Are you sure you want to restart &quot;{vps.name}&quot;? This will reboot the server and may cause temporary downtime.
              </p>
              <div className="flex space-x-4">
                <button
                  onClick={() => setShowRestartDialog(false)}
                  disabled={restarting}
                  className="flex-1 py-2 px-4 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRestart}
                  disabled={restarting}
                  className="flex-1 py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition disabled:opacity-50"
                >
                  {restarting ? 'Restarting...' : 'Restart VPS'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        {showDeleteDialog && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 max-w-md w-full mx-4">
              <div className="flex items-center mb-4">
                <AlertTriangle className="w-6 h-6 text-red-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">Delete VPS</h3>
              </div>
              <p className="text-slate-300 mb-6">
                Are you sure you want to delete &quot;{vps.name}&quot;? This action cannot be undone. The VPS will be removed from the dashboard and historical metrics will be handled according to the retention policy.
              </p>
              <div className="flex space-x-4">
                <button
                  onClick={() => setShowDeleteDialog(false)}
                  disabled={deleting}
                  className="flex-1 py-2 px-4 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex-1 py-2 px-4 bg-red-600 hover:bg-red-700 text-white rounded-lg transition disabled:opacity-50"
                >
                  {deleting ? 'Deleting...' : 'Delete VPS'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Token Regeneration Dialog */}
        {showTokenDialog && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 max-w-lg w-full mx-4">
              <div className="flex items-center mb-4">
                <RefreshCw className="w-6 h-6 text-blue-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">Agent Token Regenerated</h3>
              </div>
              <p className="text-slate-300 mb-4">
                A new agent token has been generated for &quot;{vps.name}&quot;. The old token is now invalid.
              </p>
              <p className="text-slate-400 text-sm mb-4">
                Please copy this token and reinstall the agent on your VPS:
              </p>
              <div className="bg-slate-900 rounded-lg p-4 mb-6">
                <code className="text-green-400 text-sm break-all">{newToken}</code>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-4 mb-6">
                <p className="text-slate-400 text-sm mb-2">Installation command:</p>
                <code className="text-blue-400 text-xs break-all">
                  curl -fsSL {process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/api/agent/install.sh | sudo bash -s -- {newToken}
                </code>
              </div>
              <button
                onClick={() => {
                  setShowTokenDialog(false)
                  setNewToken('')
                }}
                className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
