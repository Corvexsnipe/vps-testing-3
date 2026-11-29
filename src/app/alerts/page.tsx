'use client'

import { useState, useEffect } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import { Bell, Filter, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react'

type AlertEvent = {
  id: string
  alert_type: string
  current_value: number
  threshold: number
  status: string
  created_at: string
  resolved_at: string | null
  vps?: { name: string; ip_address: string } | null
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'active' | 'resolved'>('all')
  const [typeFilter, setTypeFilter] = useState<'all' | 'cpu' | 'ram' | 'disk'>('all')

  useEffect(() => {
    let cancelled = false

    const loadAlerts = async () => {
      try {
        const params = new URLSearchParams()
        if (filter !== 'all') params.set('status', filter)
        if (typeFilter !== 'all') params.set('type', typeFilter)

        const response = await fetch(`/api/alerts?${params.toString()}`)
        const data = await response.json()

        if (!cancelled) {
          setAlerts(data.alerts || [])
        }
      } catch (error) {
        console.error('Error loading alerts:', error)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadAlerts()

    return () => {
      cancelled = true
    }
  }, [filter, typeFilter])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <AlertTriangle className="w-5 h-5 text-orange-400" />
      case 'resolved':
        return <CheckCircle2 className="w-5 h-5 text-green-400" />
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-400" />
      default:
        return null
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-orange-500/10 text-orange-400 border-orange-500/50'
      case 'resolved':
        return 'bg-green-500/10 text-green-400 border-green-500/50'
      case 'failed':
        return 'bg-red-500/10 text-red-400 border-red-500/50'
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/50'
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'cpu':
        return 'CPU'
      case 'ram':
        return 'RAM'
      case 'disk':
        return 'Disk'
      default:
        return type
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

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white mb-2">Alert History</h1>
          <p className="text-slate-400">View and manage VPS resource alerts</p>
        </div>

        {/* Filters */}
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-4 mb-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center text-slate-400">
              <Filter className="w-4 h-4 mr-2" />
              <span className="text-sm font-medium">Filters:</span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  filter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                All Status
              </button>
              <button
                onClick={() => setFilter('active')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  filter === 'active'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                Active
              </button>
              <button
                onClick={() => setFilter('resolved')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  filter === 'resolved'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                Resolved
              </button>
            </div>

            <div className="w-px h-6 bg-slate-600" />

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setTypeFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  typeFilter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                All Types
              </button>
              <button
                onClick={() => setTypeFilter('cpu')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  typeFilter === 'cpu'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                CPU
              </button>
              <button
                onClick={() => setTypeFilter('ram')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  typeFilter === 'ram'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                RAM
              </button>
              <button
                onClick={() => setTypeFilter('disk')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  typeFilter === 'disk'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                Disk
              </button>
            </div>
          </div>
        </div>

        {/* Alerts List */}
        {alerts.length === 0 ? (
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-12 text-center">
            <Bell className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400 text-lg">No alerts found</p>
            <p className="text-slate-500 text-sm mt-2">
              {filter === 'active' && 'No active alerts at this time'}
              {filter === 'resolved' && 'No resolved alerts yet'}
              {filter === 'all' && 'Alerts will appear here when resources exceed thresholds'}
            </p>
          </div>
        ) : (
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-900/50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                      VPS
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                      Current
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                      Threshold
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                      Started
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                      Resolved
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {alerts.map((alert) => (
                    <tr key={alert.id} className="hover:bg-slate-700/30 transition">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-white">
                          {alert.vps?.name || 'Unknown'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {alert.vps?.ip_address || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/50">
                          {getTypeLabel(alert.alert_type)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                        {alert.current_value.toFixed(1)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">
                        {alert.threshold.toFixed(1)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {getStatusIcon(alert.status)}
                          <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusBadge(alert.status)}`}>
                            {alert.status}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">
                        {new Date(alert.created_at).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">
                        {alert.resolved_at ? new Date(alert.resolved_at).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
