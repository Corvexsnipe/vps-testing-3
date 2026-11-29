-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create profiles table
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT,
    email TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create vps table
CREATE TABLE vps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    hostname TEXT NOT NULL,
    ip_address TEXT NOT NULL,
    operating_system TEXT NOT NULL,
    cpu_model TEXT,
    status TEXT NOT NULL DEFAULT 'pending_installation',
    agent_token_hash TEXT NOT NULL,
    agent_last_seen TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_status CHECK (status IN ('pending_installation', 'online', 'offline', 'restarting', 'critical'))
);

-- Create vps_metrics table
CREATE TABLE vps_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vps_id UUID NOT NULL REFERENCES vps(id) ON DELETE CASCADE,
    cpu_usage NUMERIC(5,2) NOT NULL,
    ram_usage NUMERIC(5,2) NOT NULL,
    ram_used BIGINT NOT NULL,
    ram_total BIGINT NOT NULL,
    disk_usage NUMERIC(5,2) NOT NULL,
    disk_used BIGINT NOT NULL,
    disk_total BIGINT NOT NULL,
    load_average NUMERIC(5,2),
    uptime BIGINT,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create smtp_settings table
CREATE TABLE smtp_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    smtp_host TEXT NOT NULL,
    smtp_port INTEGER NOT NULL,
    smtp_username TEXT NOT NULL,
    encrypted_smtp_password TEXT NOT NULL,
    smtp_security TEXT NOT NULL DEFAULT 'tls',
    from_name TEXT NOT NULL DEFAULT 'Caspian Host',
    from_email TEXT NOT NULL DEFAULT 'no-reply@caspian.host',
    alert_recipient TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_security CHECK (smtp_security IN ('none', 'tls', 'ssl'))
);

-- Create alert_settings table
CREATE TABLE alert_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    cpu_threshold NUMERIC(5,2) NOT NULL DEFAULT 95,
    ram_threshold NUMERIC(5,2) NOT NULL DEFAULT 95,
    disk_threshold NUMERIC(5,2) NOT NULL DEFAULT 95,
    alert_interval_seconds INTEGER NOT NULL DEFAULT 60,
    alerts_enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_threshold CHECK (cpu_threshold >= 0 AND cpu_threshold <= 100 AND ram_threshold >= 0 AND ram_threshold <= 100 AND disk_threshold >= 0 AND disk_threshold <= 100),
    CONSTRAINT valid_interval CHECK (alert_interval_seconds >= 30)
);

-- Create alert_events table
CREATE TABLE alert_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    vps_id UUID NOT NULL REFERENCES vps(id) ON DELETE CASCADE,
    alert_type TEXT NOT NULL,
    current_value NUMERIC(5,2) NOT NULL,
    threshold NUMERIC(5,2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_alert_type CHECK (alert_type IN ('cpu', 'ram', 'disk')),
    CONSTRAINT valid_status CHECK (status IN ('active', 'resolved', 'failed'))
);

-- Create indexes for better query performance
CREATE INDEX idx_vps_user_id ON vps(user_id);
CREATE INDEX idx_vps_status ON vps(status);
CREATE INDEX idx_vps_agent_last_seen ON vps(agent_last_seen);
CREATE INDEX idx_vps_metrics_vps_id ON vps_metrics(vps_id);
CREATE INDEX idx_vps_metrics_recorded_at ON vps_metrics(recorded_at DESC);
CREATE INDEX idx_vps_metrics_vps_recorded ON vps_metrics(vps_id, recorded_at DESC);
CREATE INDEX idx_smtp_settings_user_id ON smtp_settings(user_id);
CREATE INDEX idx_alert_settings_user_id ON alert_settings(user_id);
CREATE INDEX idx_alert_events_user_id ON alert_events(user_id);
CREATE INDEX idx_alert_events_vps_id ON alert_events(vps_id);
CREATE INDEX idx_alert_events_status ON alert_events(status);
CREATE INDEX idx_alert_events_created_at ON alert_events(created_at DESC);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE vps ENABLE ROW LEVEL SECURITY;
ALTER TABLE vps_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE smtp_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_events ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile" ON profiles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" ON profiles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- RLS Policies for vps
CREATE POLICY "Users can view their own VPS" ON vps
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own VPS" ON vps
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own VPS" ON vps
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own VPS" ON vps
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for vps_metrics
CREATE POLICY "Users can view their own VPS metrics" ON vps_metrics
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM vps 
            WHERE vps.id = vps_metrics.vps_id 
            AND vps.user_id = auth.uid()
        )
    );

CREATE POLICY "Service role can insert metrics" ON vps_metrics
    FOR INSERT WITH CHECK (true);

-- RLS Policies for smtp_settings
CREATE POLICY "Users can view their own SMTP settings" ON smtp_settings
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own SMTP settings" ON smtp_settings
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own SMTP settings" ON smtp_settings
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own SMTP settings" ON smtp_settings
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for alert_settings
CREATE POLICY "Users can view their own alert settings" ON alert_settings
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own alert settings" ON alert_settings
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own alert settings" ON alert_settings
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own alert settings" ON alert_settings
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for alert_events
CREATE POLICY "Users can view their own alert events" ON alert_events
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Service role can insert alert events" ON alert_events
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Service role can update alert events" ON alert_events
    FOR UPDATE USING (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers to auto-update updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vps_updated_at BEFORE UPDATE ON vps
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_smtp_settings_updated_at BEFORE UPDATE ON smtp_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_alert_settings_updated_at BEFORE UPDATE ON alert_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to clean up old metrics (retention policy)
CREATE OR REPLACE FUNCTION cleanup_old_metrics()
RETURNS void AS $$
BEGIN
    DELETE FROM vps_metrics
    WHERE recorded_at < NOW() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql;

-- Function to clean up old alert events (retention policy)
CREATE OR REPLACE FUNCTION cleanup_old_alert_events()
RETURNS void AS $$
BEGIN
    DELETE FROM alert_events
    WHERE created_at < NOW() - INTERVAL '90 days'
    AND status IN ('resolved', 'failed');
END;
$$ LANGUAGE plpgsql;

-- Create a function to handle profile creation on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (user_id, email, name)
    VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'name');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
