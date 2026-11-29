#!/usr/bin/env python3
"""
Caspian Host Agent - Ubuntu VPS Monitoring Agent
Collects system metrics and sends them to the Caspian Host panel
"""

import os
import sys
import json
import time
import signal
import requests
import platform
import subprocess
from datetime import datetime

# Configuration
CONFIG_FILE = '/etc/caspian-agent/config.json'
LOG_FILE = '/var/log/caspian-agent/agent.log'

class CaspianAgent:
    def __init__(self):
        self.config = self.load_config()
        self.running = True
        self.panel_url = self.config.get('panel_url')
        self.token = self.config.get('token')
        self.vps_id = self.config.get('vps_id')
        self.interval = 30  # Send metrics every 30 seconds

    def load_config(self):
        """Load configuration from file"""
        try:
            with open(CONFIG_FILE, 'r') as f:
                return json.load(f)
        except Exception as e:
            self.log(f"Failed to load config: {e}")
            sys.exit(1)

    def log(self, message):
        """Log message to file"""
        try:
            os.makedirs(os.path.dirname(LOG_FILE), exist_ok=True)
            timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            with open(LOG_FILE, 'a') as f:
                f.write(f"[{timestamp}] {message}\n")
        except:
            pass

    def get_cpu_usage(self):
        """Get CPU usage percentage"""
        try:
            # Get CPU stats from /proc/stat
            with open('/proc/stat', 'r') as f:
                lines = f.readlines()
            
            for line in lines:
                if line.startswith('cpu '):
                    parts = line.split()
                    idle = int(parts[4])
                    total = sum(int(x) for x in parts[1:])
                    
                    # Calculate usage (simplified)
                    # For more accurate results, we'd need to track previous values
                    # This is a basic implementation
                    return min(100.0, max(0.0, 100.0 - (idle / total * 100)))
        except Exception as e:
            self.log(f"Error getting CPU usage: {e}")
        return 0.0

    def get_ram_usage(self):
        """Get RAM usage"""
        try:
            with open('/proc/meminfo', 'r') as f:
                lines = f.readlines()
            
            meminfo = {}
            for line in lines:
                parts = line.split()
                if len(parts) >= 2:
                    meminfo[parts[0].rstrip(':')] = int(parts[1])
            
            total = meminfo.get('MemTotal', 1)
            available = meminfo.get('MemAvailable', meminfo.get('MemFree', 0))
            used = total - available
            
            usage_percent = (used / total) * 100
            return {
                'usage': usage_percent,
                'used': used * 1024,  # Convert to bytes
                'total': total * 1024
            }
        except Exception as e:
            self.log(f"Error getting RAM usage: {e}")
        return {'usage': 0.0, 'used': 0, 'total': 0}

    def get_disk_usage(self):
        """Get disk usage for root partition"""
        try:
            result = subprocess.run(['df', '/'], capture_output=True, text=True)
            lines = result.stdout.split('\n')
            
            if len(lines) >= 2:
                parts = lines[1].split()
                total = int(parts[1])
                used = int(parts[2])
                usage_percent = (used / total) * 100
                
                return {
                    'usage': usage_percent,
                    'used': total * 1024,  # Convert to bytes
                    'total': used * 1024
                }
        except Exception as e:
            self.log(f"Error getting disk usage: {e}")
        return {'usage': 0.0, 'used': 0, 'total': 0}

    def get_load_average(self):
        """Get system load average"""
        try:
            with open('/proc/loadavg', 'r') as f:
                parts = f.read().split()
                return float(parts[0])
        except Exception as e:
            self.log(f"Error getting load average: {e}")
        return 0.0

    def get_uptime(self):
        """Get system uptime in seconds"""
        try:
            with open('/proc/uptime', 'r') as f:
                uptime = float(f.read().split()[0])
                return int(uptime)
        except Exception as e:
            self.log(f"Error getting uptime: {e}")
        return 0

    def get_cpu_model(self):
        """Get CPU model name"""
        try:
            result = subprocess.run(['cat', '/proc/cpuinfo'], capture_output=True, text=True)
            for line in result.stdout.split('\n'):
                if line.startswith('model name'):
                    return line.split(':', 1)[1].strip()
        except Exception as e:
            self.log(f"Error getting CPU model: {e}")
        return 'Unknown'

    def get_hostname(self):
        """Get system hostname"""
        try:
            return platform.node()
        except Exception as e:
            self.log(f"Error getting hostname: {e}")
        return 'unknown'

    def get_ip_address(self):
        """Get primary IP address"""
        try:
            result = subprocess.run(['hostname', '-I'], capture_output=True, text=True)
            ips = result.stdout.strip().split()
            return ips[0] if ips else 'unknown'
        except Exception as e:
            self.log(f"Error getting IP address: {e}")
        return 'unknown'

    def get_operating_system(self):
        """Get operating system information"""
        try:
            result = subprocess.run(['lsb_release', '-ds'], capture_output=True, text=True)
            if result.returncode == 0:
                return result.stdout.strip()
            
            # Fallback
            return platform.platform()
        except Exception as e:
            self.log(f"Error getting OS: {e}")
        return 'Unknown'

    def register(self):
        """Register this VPS with the panel"""
        try:
            payload = {
                'token': self.token,
                'hostname': self.get_hostname(),
                'ip_address': self.get_ip_address(),
                'operating_system': self.get_operating_system(),
                'cpu_model': self.get_cpu_model()
            }
            
            response = requests.post(
                f'{self.panel_url}/api/agent/register',
                json=payload,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                self.vps_id = data.get('vps_id')
                self.log(f"Registered successfully as VPS: {data.get('vps_name')}")
                return True
            else:
                self.log(f"Registration failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            self.log(f"Registration error: {e}")
            return False

    def send_heartbeat(self):
        """Send heartbeat to panel"""
        try:
            payload = {'token': self.token}
            response = requests.post(
                f'{self.panel_url}/api/agent/heartbeat',
                json=payload,
                timeout=10
            )
            return response.status_code == 200
        except Exception as e:
            self.log(f"Heartbeat error: {e}")
            return False

    def send_metrics(self):
        """Send metrics to panel"""
        try:
            ram = self.get_ram_usage()
            disk = self.get_disk_usage()
            
            payload = {
                'token': self.token,
                'cpu_usage': self.get_cpu_usage(),
                'ram_usage': ram['usage'],
                'ram_used': ram['used'],
                'ram_total': ram['total'],
                'disk_usage': disk['usage'],
                'disk_used': disk['used'],
                'disk_total': disk['total'],
                'load_average': self.get_load_average(),
                'uptime': self.get_uptime()
            }
            
            response = requests.post(
                f'{self.panel_url}/api/agent/metrics',
                json=payload,
                timeout=30
            )
            
            if response.status_code == 200:
                self.log("Metrics sent successfully")
                return True
            else:
                self.log(f"Metrics send failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            self.log(f"Metrics error: {e}")
            return False

    def check_commands(self):
        """Check for pending commands from panel"""
        try:
            # This would poll for commands from the panel
            # For now, we'll implement a simple check
            response = requests.get(
                f'{self.panel_url}/api/agent/commands',
                params={'token': self.token},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                commands = data.get('commands', [])
                
                for cmd in commands:
                    self.execute_command(cmd)
        except Exception as e:
            self.log(f"Command check error: {e}")

    def execute_command(self, command):
        """Execute a command from the panel"""
        try:
            if command['type'] == 'restart':
                self.log("Executing restart command")
                subprocess.run(['systemctl', 'reboot'])
                
                # Send result before reboot
                try:
                    requests.post(
                        f'{self.panel_url}/api/agent/command-result',
                        json={
                            'token': self.token,
                            'command': 'restart',
                            'success': True
                        },
                        timeout=5
                    )
                except:
                    pass
        except Exception as e:
            self.log(f"Command execution error: {e}")

    def stop(self):
        """Stop the agent"""
        self.running = False
        self.log("Agent stopping")

    def run(self):
        """Main agent loop"""
        self.log("Caspian Agent starting")
        
        # Register with panel
        if not self.register():
            self.log("Failed to register, retrying in 60 seconds...")
            time.sleep(60)
            if not self.register():
                self.log("Registration failed after retry, exiting")
                return
        
        self.log("Agent registered and running")
        
        while self.running:
            try:
                # Send heartbeat
                self.send_heartbeat()
                
                # Send metrics
                self.send_metrics()
                
                # Check for commands
                self.check_commands()
                
                # Wait for next interval
                time.sleep(self.interval)
                
            except KeyboardInterrupt:
                self.stop()
                break
            except Exception as e:
                self.log(f"Error in main loop: {e}")
                time.sleep(60)  # Wait before retrying

def signal_handler(signum, frame):
    """Handle shutdown signals"""
    agent.stop()
    sys.exit(0)

if __name__ == '__main__':
    agent = CaspianAgent()
    
    signal.signal(signal.SIGTERM, signal_handler)
    signal.signal(signal.SIGINT, signal_handler)
    
    agent.run()
