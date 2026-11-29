# Caspian Host VPS Control Panel

A production-ready VPS monitoring and management panel for Ubuntu servers. Built with Next.js, TypeScript, Supabase, and deployed on Vercel.

## Features

- **Real-time Monitoring**: CPU, RAM, Disk usage with historical charts
- **Alert System**: Configurable thresholds with automatic email alerts
- **VPS Management**: Add, restart, delete VPS servers
- **Secure Agent**: Lightweight Ubuntu monitoring agent with systemd support
- **Authentication**: Supabase Auth with secure session handling
- **Data Retention**: Automatic cleanup of old metrics and alerts
- **Responsive Design**: Premium dark theme with modern UI

## Technology Stack

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS, Recharts
- **Backend**: Next.js API Routes, Server Actions
- **Database**: Supabase PostgreSQL with Row Level Security
- **Authentication**:Supabase Auth
- **Email**: Nodemailer with SMTP
- **Deployment**: Vercel with Cron Jobs
- **Agent**: Python 3 with systemd

## Database Setup for Beginners

This project uses Supabase for the database. You don't need to manually create tables - everything is automated with migrations.

### Step 1: Create a Supabase Account

1. Go to [supabase.com](https://supabase.com)
2. Click "Start your project"
3. Sign up with GitHub or email
4. Verify your email address

### Step 2: Create a New Supabase Project

1. Click "New Project"
2. Choose a name (e.g., "caspian-host-panel")
3. Set a strong database password (save this!)
4. Select a region closest to you
5. Click "Create new project"
6. Wait for the project to be provisioned (1-2 minutes)

### Step 3: Get Your Credentials

1. Go to your project's dashboard
2. Click "Settings" → "API"
3. Copy the following values:
   - **Project URL** (NEXT_PUBLIC_SUPABASE_URL)
   - **anon public** key (NEXT_PUBLIC_SUPABASE_ANON_KEY)
   - **service_role** key (SUPABASE_SERVICE_ROLE_KEY) - Keep this secret!

### Step 4: Run Database Migration

1. In your Supabase dashboard, click "SQL Editor"
2. Click "New Query"
3. Copy the entire contents of `supabase/migrations/001_initial_schema.sql`
4. Paste it into the SQL editor
5. Click "Run" or press Ctrl+Enter
6. Wait for the migration to complete

This will automatically create:
- All required tables (profiles, vps, vps_metrics, smtp_settings, alert_settings, alert_events)
- Row Level Security policies
- Indexes for performance
- Database functions for cleanup
- Triggers for automatic updates

### Step 5: Configure Email Auth (Optional)

1. In Supabase dashboard, go to "Authentication" → "Providers"
2. Enable "Email" provider
3. Configure email settings if you want custom email templates

## How to Add an Ubuntu VPS

### Step 1: Login to the Panel

1. Open the Caspian Host panel
2. Click "Sign up" to create an account
3. Enter your name, email, and password
4. You'll be redirected to the dashboard

### Step 2: Add a VPS

1. Click "Add VPS" in the top right
2. Enter the VPS details:
   - **VPS Name**: Any custom name (e.g., "Production Server", "Node 01", "Game Server")
   - **Hostname**: Server hostname (e.g., server01.example.com)
   - **IP Address**: Server IP (e.g., 192.168.1.100)
   - **Operating System**: Select Ubuntu version
3. Click "Create VPS"

### Step 3: Install the Agent

1. After creating the VPS, you'll see an installation command
2. Copy the installation command
3. SSH into your Ubuntu VPS:
   ```bash
   ssh root@YOUR_VPS_IP
   ```
4. Paste the installation command and press Enter
5. Wait for the installation to complete
6. The agent will automatically start and connect to the panel

### Step 4: Verify Connection

1. Go back to the Caspian Host dashboard
2. Your VPS should appear as "Online" within 30 seconds
3. You'll see real-time CPU, RAM, and Disk metrics

## Local Development Setup

### Prerequisites

- Node.js 18+ installed
- npm or yarn installed
- Supabase project created (see above)

### Step 1: Clone and Install

```bash
git clone <your-repo-url>
cd devintest_panel_vps
npm install
```

### Step 2: Configure Environment Variables

1. Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

2. Edit `.env.local` and add your Supabase credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
CRON_SECRET=your-random-secret
ENCRYPTION_KEY=your-32-character-hex-key
```

3. Generate a random encryption key (Node.js):
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Step 3: Run Database Migration

Follow the "Database Setup for Beginners" section above to run the migration in your Supabase dashboard.

### Step 4: Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Vercel Deployment

### Step 1: Push to GitHub

1. Create a new repository on GitHub
2. Push your code:
```bash
git add .
git commit -m "Initial commit"
git remote add origin <your-github-repo-url>
git push -u origin main
```

### Step 2: Deploy to Vercel

1. Go to [vercel.com](https://vercel.com)
2. Click "Add New Project"
3. Import your GitHub repository
4. Configure environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` (your Vercel domain)
   - `CRON_SECRET` (generate a random string)
   - `ENCRYPTION_KEY` (generate a 32-character hex key)
5. Click "Deploy"
6. Wait for deployment to complete

### Step 3: Configure Cron Job

The `vercel.json` file includes a cron job configuration that runs every minute to process alerts. This is automatically configured when you deploy.

## SMTP Configuration

### Step 1: Go to SMTP Settings

1. Login to the panel
2. Click "Settings" → "SMTP Settings"

### Step 2: Enter SMTP Details

- **SMTP Host**: e.g., smtp.gmail.com
- **SMTP Port**: e.g., 587 for TLS, 465 for SSL
- **SMTP Username**: Your email address
- **SMTP Password**: Your email password or app password
- **Security**: TLS or SSL
- **From Name**: Caspian Host (or your custom name)
- **From Email**: no-reply@caspian.host (or your custom email)
- **Alert Recipient**: Where to send alerts

### Step 3: Test SMTP

Click "Test SMTP" to send a test email and verify your configuration.

### Common SMTP Providers

**Gmail**:
- Host: smtp.gmail.com
- Port: 587
- Security: TLS
- Note: Use an App Password if 2FA is enabled

**Outlook**:
- Host: smtp-mail.outlook.com
- Port: 587
- Security: TLS

**SendGrid**:
- Host: smtp.sendgrid.net
- Port: 587
- Security: TLS

## Alert Configuration

### Step 1: Go to Alert Settings

1. Click "Settings" → "Alert Settings"

### Step 2: Configure Thresholds

- **CPU Threshold**: Default 95% (alert when CPU ≥ threshold)
- **RAM Threshold**: Default 95% (alert when RAM ≥ threshold)
- **Disk Threshold**: Default 95% (alert when Disk ≥ threshold)
- **Alert Interval**: Default 60 seconds (how often to repeat alerts)
- **Enable Alerts**: Toggle to enable/disable alerts

### How Alerts Work

1. When a resource exceeds its threshold, an alert is triggered
2. An email is sent to the configured recipient
3. Alerts repeat every X seconds while the condition remains critical
4. When multiple resources are critical on one VPS, one combined email is sent
5. When multiple VPS are critical, one combined email containing all VPS is sent
6. Alerts automatically stop when the resource drops below the threshold

## How the Monitoring Agent Works

### Architecture

```
Ubuntu VPS → Caspian Agent → HTTPS → Vercel API → Supabase → Dashboard
```

### Agent Features

- **Lightweight**: Python-based agent with minimal resource usage
- **Secure**: Uses unique tokens per VPS, tokens are hashed in database
- **Automatic**: Runs as systemd service, auto-starts on boot
- **Resilient**: Automatic retry on connection failure
- **Comprehensive**: Collects CPU, RAM, Disk, Load Average, Uptime

### Agent Installation

The installation script (`public/api/agent/install.sh`):
1. Detects operating system
2. Validates Ubuntu compatibility
3. Installs Python dependencies
4. Downloads and configures the agent
5. Creates systemd service
6. Enables and starts the service
7. Registers with the panel
8. Begins sending metrics

### Agent Commands

```bash
# Check agent status
systemctl status caspian-agent

# View agent logs
journalctl -u caspian-agent -f

# Restart agent
systemctl restart caspian-agent

# Stop agent
systemctl stop caspian-agent

# Start agent
systemctl start caspian-agent
```

## Troubleshooting

### Agent Not Connecting

1. Check agent status:
```bash
systemctl status caspian-agent
```

2. View logs for errors:
```bash
journalctl -u caspian-agent -n 50
```

3. Verify the panel URL in `/etc/caspian-agent/config.json`

4. Check if the token is valid (regenerate if needed)

5. Ensure the VPS can reach the panel (firewall, network)

### VPS Shows Offline

1. Check if agent is running on the VPS
2. Verify network connectivity between VPS and panel
3. Check agent logs for errors
4. Ensure the agent token hasn't been revoked

### Alerts Not Sending

1. Verify SMTP settings are configured correctly
2. Test SMTP configuration
3. Check if alerts are enabled in settings
4. Verify thresholds are being exceeded
5. Check Vercel logs for cron job errors

### Database Issues

1. Verify migration was run successfully
2. Check Supabase logs for errors
3. Ensure RLS policies are enabled
4. Verify service role key is correct

## Agent Restart/Uninstall

### Restart Agent

```bash
systemctl restart caspian-agent
```

### Stop Agent

```bash
systemctl stop caspian-agent
```

### Disable Auto-Start

```bash
systemctl disable caspian-agent
```

### Uninstall Agent

```bash
# Stop the service
systemctl stop caspian-agent

# Disable the service
systemctl disable caspian-agent

# Remove service file
rm /etc/systemd/system/caspian-agent.service

# Reload systemd
systemctl daemon-reload

# Remove agent files
rm -rf /opt/caspian-agent
rm -rf /etc/caspian-agent
rm -rf /var/log/caspian-agent

# Remove Python dependencies (optional)
pip3 uninstall requests -y
```

## Security Features

- **Row Level Security**: Users can only access their own data
- **Token Authentication**: Each VPS has a unique token
- **Hashed Tokens**: Tokens are stored as SHA-256 hashes
- **Encrypted SMTP**: SMTP passwords are encrypted with AES-256-GCM
- **Protected Endpoints**: Cron and agent endpoints require secrets
- **No SSH Required**: Panel never needs SSH access to VPS
- **No Password Storage**: SSH passwords are never stored

## Environment Variables

| Variable | Type | Description |
|-----------|------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | Supabase service role key (secret) |
| `NEXT_PUBLIC_APP_URL` | Public | Application URL for agent commands |
| `CRON_SECRET` | Server | Secret to secure cron endpoint |
| `ENCRYPTION_KEY` | Server | 32-character hex key for encryption |

## Data Retention

- **VPS Metrics**: Retained for 30 days
- **Alert Events**: Retained for 90 days (resolved/failed only)
- **Cleanup**: Automatic cleanup runs with cron job

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review agent logs on the VPS
3. Check Vercel deployment logs
4. Verify Supabase configuration

## License

This project is proprietary software for Caspian Host.
