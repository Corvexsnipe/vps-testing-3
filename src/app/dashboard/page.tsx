import { redirect } from 'next/navigation'
import DashboardLayout from '@/components/DashboardLayout'
import { Server, Activity, AlertTriangle, CheckCircle2, Cpu, HardDrive, MemoryStick } from 'lucide-react'
import Link from 'next/link'
import { getSessionUser } from '@/lib/auth'
import { query } from '@/lib/db'

type VPSRow = {
  id: string
  name: string
  ip_address: string
  status: string
  agent_last_seen: string | null
  operating_system: string | null
  cpu_model: string | null
  hostname: string | null
  created_at: string
  [key: string]: unknown
}

type MetricRow = {
  vps_id: string
  cpu_usage: number
  ram_usage: number
  disk_usage: number
  recorded_at: string
  [key: string]: unknown
}

async function getDashboardData() {
  const user = await getSessionUser()

  if (!user) {
    redirect('/login')
  }

  const vpsList = await query<VPSRow>(
    'SELECT * FROM vps WHERE user_id = ? ORDER BY created_at DESC',
    [user.id]
  )

  const vpsIds = vpsList.map((vps) => vps.id)
  const metrics = vpsIds.length > 0
    ? await query<MetricRow>(
        `SELECT vps_id, cpu_usage, ram_usage, disk_usage, recorded_at
         FROM vps_metrics
         WHERE vps_id IN (${vpsIds.map(() => '?').join(',')})
         ORDER BY recorded_at DESC
         LIMIT 1000`,
        vpsIds
      )
    : []

  const totalVPS = vpsList?.length || 0
  const onlineVPS = vpsList?.filter(v => v.status === 'online').length || 0
  const offlineVPS = vpsList?.filter(v => v.status === 'offline').length || 0
  const criticalVPS = vpsList?.filter(v => v.status === 'critical').length || 0

  const latestMetrics = new Map()
  metrics?.forEach(metric => {
    if (!latestMetrics.has(metric.vps_id)) {
      latestMetrics.set(metric.vps_id, metric)
    }
  })

  const metricsArray = Array.from(latestMetrics.values())
  const avgCPU = metricsArray.length > 0
    ? metricsArray.reduce((sum, m) => sum + Number(m.cpu_usage), 0) / metricsArray.length
    : 0
  const avgRAM = metricsArray.length > 0
    ? metricsArray.reduce((sum, m) => sum + Number(m.ram_usage), 0) / metricsArray.length
    : 0
  const avgDisk = metricsArray.length > 0
    ? metricsArray.reduce((sum, m) => sum + Number(m.disk_usage), 0) / metricsArray.length
    : 0

  return {
    user,
    vpsList: vpsList || [],
    totalVPS,
    onlineVPS,
    offlineVPS,
    criticalVPS,
    avgCPU,
    avgRAM,
    avgDisk,
    latestMetrics,
  }
}

function getStatusColor(status: string) {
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

function formatUptime(seconds: number | null) {
  if (!seconds) return 'N/A'
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

function formatBytes(bytes: number | null) {
  if (!bytes) return 'N/A'
  const gb = bytes / (1024 * 1024 * 1024)
  return `${gb.toFixed(1)} GB`
}

export default async function DashboardPage() {
  const data = await getDashboardData()

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Total VPS</p>
                <p className="text-3xl font-bold text-white mt-1">{data.totalVPS}</p>
              </div>
              <div className="p-3 bg-blue-500/20 rounded-lg">
                <Server className="w-6 h-6 text-blue-400" />
              </div>
            </div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Online</p>
                <p className="text-3xl font-bold text-green-400 mt-1">{data.onlineVPS}</p>
              </div>
              <div className="p-3 bg-green-500/20 rounded-lg">
                <CheckCircle2 className="w-6 h-6 text-green-400" />
              </div>
            </div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Offline</p>
                <p className="text-3xl font-bold text-red-400 mt-1">{data.offlineVPS}</p>
              </div>
              <div className="p-3 bg-red-500/20 rounded-lg">
                <Activity className="w-6 h-6 text-red-400" />
              </div>
            </div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Critical</p>
                <p className="text-3xl font-bold text-orange-400 mt-1">{data.criticalVPS}</p>
              </div>
              <div className="p-3 bg-orange-500/20 rounded-lg">
                <AlertTriangle className="w-6 h-6 text-orange-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Average Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Average CPU</p>
                <p className="text-2xl font-bold text-white mt-1">{data.avgCPU.toFixed(1)}%</p>
              </div>
              <div className="p-3 bg-purple-500/20 rounded-lg">
                <Cpu className="w-6 h-6 text-purple-400" />
              </div>
            </div>
            <div className="mt-4 h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-500 transition-all"
                style={{ width: `${Math.min(data.avgCPU, 100)}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Average RAM</p>
                <p className="text-2xl font-bold text-white mt-1">{data.avgRAM.toFixed(1)}%</p>
              </div>
              <div className="p-3 bg-cyan-500/20 rounded-lg">
                <MemoryStick className="w-6 h-6 text-cyan-400" />
              </div>
            </div>
            <div className="mt-4 h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-cyan-500 transition-all"
                style={{ width: `${Math.min(data.avgRAM, 100)}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Average Disk</p>
                <p className="text-2xl font-bold text-white mt-1">{data.avgDisk.toFixed(1)}%</p>
              </div>
              <div className="p-3 bg-pink-500/20 rounded-lg">
                <HardDrive className="w-6 h-6 text-pink-400" />
              </div>
            </div>
            <div className="mt-4 h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-pink-500 transition-all"
                style={{ width: `${Math.min(data.avgDisk, 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* VPS List */}
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white">VPS Servers</h3>
            {data.vpsList.length === 0 && (
              <Link
                href="/vps/add"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition text-sm font-medium"
              >
                Add Your First VPS
              </Link>
            )}
          </div>

          {data.vpsList.length === 0 ? (
            <div className="text-center py-12">
              <Server className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400 text-lg">No VPS servers added yet</p>
              <p className="text-slate-500 text-sm mt-2">Add your first Ubuntu VPS to start monitoring</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.vpsList.map((vps) => {
                const metrics = data.latestMetrics.get(vps.id)
                return (
                  <Link
                    key={vps.id}
                    href={`/vps/${vps.id}`}
                    className="bg-slate-900/50 border border-slate-700/50 rounded-lg p-5 hover:border-slate-600 transition group"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h4 className="text-lg font-semibold text-white group-hover:text-blue-400 transition">
                          {vps.name}
                        </h4>
                        <p className="text-slate-400 text-sm mt-1">{vps.ip_address}</p>
                      </div>
                      <div className={`w-3 h-3 rounded-full ${getStatusColor(vps.status)}`} />
                    </div>

                    {metrics && vps.status === 'online' ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-400">CPU</span>
                          <span className="text-white font-medium">{metrics.cpu_usage.toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-purple-500"
                            style={{ width: `${metrics.cpu_usage}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-400">RAM</span>
                          <span className="text-white font-medium">{metrics.ram_usage.toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-cyan-500"
                            style={{ width: `${metrics.ram_usage}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-400">Disk</span>
                          <span className="text-white font-medium">{metrics.disk_usage.toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-pink-500"
                            style={{ width: `${metrics.disk_usage}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm text-slate-400">
                        {vps.status === 'pending_installation' && 'Pending agent installation'}
                        {vps.status === 'offline' && 'Agent offline'}
                        {vps.status === 'restarting' && 'Server restarting'}
                        {vps.status === 'critical' && 'Critical resources detected'}
                      </div>
                    )}

                    {vps.agent_last_seen && (
                      <p className="text-xs text-slate-500 mt-4">
                        Last seen: {new Date(vps.agent_last_seen).toLocaleString()}
                      </p>
                    )}
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
