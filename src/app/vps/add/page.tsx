'use client'

import { useState } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

type CreatedVPS = {
  id: string
  name: string
  ip_address: string
  operating_system: string
}

export default function AddVPSPage() {
  const [name, setName] = useState('')
  const [hostname, setHostname] = useState('')
  const [ipAddress, setIpAddress] = useState('')
  const [operatingSystem, setOperatingSystem] = useState('Ubuntu 22.04')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [createdVPS, setCreatedVPS] = useState<CreatedVPS | null>(null)
  const [installToken, setInstallToken] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess(false)

    try {
      const response = await fetch('/api/vps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          hostname,
          ip_address: ipAddress,
          operating_system: operatingSystem,
        }),
      })
      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to create VPS')
      }

      setCreatedVPS(data.vps)
      setInstallToken(data.token)
      setSuccess(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create VPS')
    } finally {
      setLoading(false)
    }
  }

  const copyCommand = () => {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin
    const command = `curl -fsSL ${appUrl}/api/agent/install.sh | sudo bash -s -- ${installToken}`
    navigator.clipboard.writeText(command)
  }

  if (success && createdVPS) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin
    const command = `curl -fsSL ${appUrl}/api/agent/install.sh | sudo bash -s -- ${installToken}`

    return (
      <DashboardLayout>
        <div className="max-w-3xl mx-auto">
          <Link
            href="/dashboard"
            className="inline-flex items-center text-slate-400 hover:text-white mb-6 transition"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Link>

          <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-white mb-2">VPS Created Successfully</h1>
              <p className="text-slate-400">Install the Caspian Host Agent on your Ubuntu VPS</p>
            </div>

            <div className="space-y-6">
              <div className="bg-slate-900/50 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-white mb-4">VPS Information</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-slate-400">VPS Name</p>
                    <p className="text-white font-medium">{createdVPS.name}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Status</p>
                    <p className="text-yellow-400 font-medium">Pending Agent Installation</p>
                  </div>
                  <div>
                    <p className="text-slate-400">IP Address</p>
                    <p className="text-white font-medium">{createdVPS.ip_address}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Operating System</p>
                    <p className="text-white font-medium">{createdVPS.operating_system}</p>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/50 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-white mb-4">Installation Instructions</h3>
                <ol className="list-decimal list-inside space-y-2 text-slate-300">
                  <li>Connect to your Ubuntu VPS using SSH</li>
                  <li>Run the following command as root or with sudo</li>
                  <li>Wait for the agent to install and connect</li>
                  <li>Your VPS will automatically appear as Online</li>
                </ol>
              </div>

              <div className="bg-slate-900/50 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-white mb-4">Installation Command</h3>
                <div className="bg-slate-950 rounded-lg p-4 font-mono text-sm text-green-400 overflow-x-auto">
                  <code>{command}</code>
                </div>
                <button
                  onClick={copyCommand}
                  className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition text-sm font-medium"
                >
                  Copy Command
                </button>
                <p className="text-slate-500 text-xs mt-2">
                  This token will not be shown again. Save it if needed.
                </p>
              </div>

              <div className="flex space-x-4">
                <Link
                  href="/dashboard"
                  className="flex-1 py-3 px-4 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition text-center font-medium"
                >
                  Go to Dashboard
                </Link>
                <Link
                  href={`/vps/${createdVPS.id}`}
                  className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition text-center font-medium"
                >
                  View VPS
                </Link>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto">
        <Link
          href="/dashboard"
          className="inline-flex items-center text-slate-400 hover:text-white mb-6 transition"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Link>

        <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white mb-2">Add New VPS</h1>
            <p className="text-slate-400">Add your Ubuntu VPS to start monitoring</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-slate-300 mb-2">
                VPS Name *
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                placeholder="e.g., Production Server, Node 01, Game Server"
              />
              <p className="text-slate-500 text-xs mt-1">
                Enter any custom name for your VPS
              </p>
            </div>

            <div>
              <label htmlFor="hostname" className="block text-sm font-medium text-slate-300 mb-2">
                Hostname *
              </label>
              <input
                id="hostname"
                type="text"
                value={hostname}
                onChange={(e) => setHostname(e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                placeholder="e.g., server01.example.com"
              />
            </div>

            <div>
              <label htmlFor="ipAddress" className="block text-sm font-medium text-slate-300 mb-2">
                IP Address *
              </label>
              <input
                id="ipAddress"
                type="text"
                value={ipAddress}
                onChange={(e) => setIpAddress(e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                placeholder="e.g., 192.168.1.100"
              />
            </div>

            <div>
              <label htmlFor="operatingSystem" className="block text-sm font-medium text-slate-300 mb-2">
                Operating System *
              </label>
              <select
                id="operatingSystem"
                value={operatingSystem}
                onChange={(e) => setOperatingSystem(e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              >
                <option value="Ubuntu 20.04">Ubuntu 20.04 LTS</option>
                <option value="Ubuntu 22.04">Ubuntu 22.04 LTS</option>
                <option value="Ubuntu 24.04">Ubuntu 24.04 LTS</option>
              </select>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating VPS...' : 'Create VPS'}
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  )
}
