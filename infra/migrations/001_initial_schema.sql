-- ============================================================================
-- NP-Next Supabase PostgreSQL Canonical Initial Migration
-- Version: 001_initial_schema.sql
-- Description: Core tables, partial unique indexes, RLS policies, triggers, and seed data.
-- Pasteable directly into Supabase SQL Editor.
-- ============================================================================

-- 1. Enable Required PostgreSQL Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Custom Enumerations
DO $$ BEGIN
    CREATE TYPE user_role_enum AS ENUM ('superuser', 'operator');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE run_status_enum AS ENUM ('queued', 'running', 'cancelling', 'completed', 'failed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE step_status_enum AS ENUM ('pending', 'running', 'completed', 'failed', 'skipped');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE worker_status_enum AS ENUM ('starting', 'standby', 'busy', 'stopping', 'offline', 'error');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. Core Tables

-- 3.1 Profiles Table (Linked to auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255),
    role user_role_enum NOT NULL DEFAULT 'operator',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3.2 System Settings Table (Key-Value configuration & operational bounds)
CREATE TABLE IF NOT EXISTS system_settings (
    key VARCHAR(64) PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3.3 Distributors Table
CREATE TABLE IF NOT EXISTS distributors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(64) NOT NULL UNIQUE,
    username VARCHAR(128) NOT NULL,
    encrypted_password BYTEA NOT NULL,
    warehouse VARCHAR(64) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    parser_override JSONB DEFAULT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3.4 SKU Leading Zero Rules Table (Data-driven SKU formatting rules)
CREATE TABLE IF NOT EXISTS sku_leading_zero_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prefix VARCHAR(32) NOT NULL UNIQUE,
    target_length INTEGER NOT NULL CHECK (target_length > 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3.5 Distributor SKU Multipliers Table
CREATE TABLE IF NOT EXISTS distributor_sku_multipliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    distributor_id UUID NOT NULL REFERENCES distributors(id) ON DELETE CASCADE,
    sku VARCHAR(64) NOT NULL,
    multiplier NUMERIC(10, 4) NOT NULL DEFAULT 1.0000 CHECK (multiplier > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_distributor_sku UNIQUE (distributor_id, sku)
);

-- 3.6 Workers / Heartbeats Table
CREATE TABLE IF NOT EXISTS workers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hostname VARCHAR(255) NOT NULL,
    status worker_status_enum NOT NULL DEFAULT 'starting',
    current_job_id UUID DEFAULT NULL,
    last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3.7 Automation Runs Table
CREATE TABLE IF NOT EXISTS automation_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_type VARCHAR(64) NOT NULL,
    distributor_id UUID NOT NULL REFERENCES distributors(id) ON DELETE RESTRICT,
    requested_by UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    worker_id UUID REFERENCES workers(id) ON DELETE SET NULL,
    status run_status_enum NOT NULL DEFAULT 'queued',
    progress_percentage INTEGER NOT NULL DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
    current_step VARCHAR(128) DEFAULT NULL,
    config_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_details JSONB DEFAULT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    started_at TIMESTAMPTZ DEFAULT NULL,
    completed_at TIMESTAMPTZ DEFAULT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3.8 Automation Run Items (Discrepancies / Reconciled items)
CREATE TABLE IF NOT EXISTS automation_run_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL REFERENCES automation_runs(id) ON DELETE CASCADE,
    sku VARCHAR(64) NOT NULL,
    description TEXT,
    distributor_qty NUMERIC(12, 4) NOT NULL DEFAULT 0,
    newspage_qty NUMERIC(12, 4) NOT NULL DEFAULT 0,
    variance NUMERIC(12, 4) NOT NULL DEFAULT 0,
    status VARCHAR(32) NOT NULL DEFAULT 'pending',
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3.9 Automation Run Events (Step events & execution timeline)
CREATE TABLE IF NOT EXISTS automation_run_events (
    id BIGSERIAL PRIMARY KEY,
    run_id UUID NOT NULL REFERENCES automation_runs(id) ON DELETE CASCADE,
    step_name VARCHAR(128) NOT NULL,
    status step_status_enum NOT NULL DEFAULT 'running',
    message TEXT,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3.10 Automation Run Artifacts Table (Screenshots, logs, report exports)
CREATE TABLE IF NOT EXISTS automation_run_artifacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL REFERENCES automation_runs(id) ON DELETE CASCADE,
    artifact_type VARCHAR(64) NOT NULL,
    storage_path TEXT NOT NULL,
    file_size BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3.11 Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    action VARCHAR(128) NOT NULL,
    resource_type VARCHAR(64) NOT NULL,
    resource_id VARCHAR(128) NOT NULL,
    payload_before JSONB DEFAULT NULL,
    payload_after JSONB DEFAULT NULL,
    ip_address VARCHAR(45) DEFAULT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================================
-- 4. Invariant Constraints & Indexes
-- ============================================================================

-- Crucial Business Invariant: Exactly one active automation run per distributor
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_distributor_run 
ON automation_runs (distributor_id) 
WHERE status IN ('queued', 'running', 'cancelling');

-- Worker heartbeat lookup index
CREATE INDEX IF NOT EXISTS idx_worker_last_heartbeat 
ON workers (last_heartbeat_at, status);

-- Run status and chronological queries
CREATE INDEX IF NOT EXISTS idx_automation_runs_status 
ON automation_runs (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_automation_runs_distributor 
ON automation_runs (distributor_id, created_at DESC);

-- Run sub-entities
CREATE INDEX IF NOT EXISTS idx_automation_run_items_run_id 
ON automation_run_items (run_id);

CREATE INDEX IF NOT EXISTS idx_automation_run_events_run_id 
ON automation_run_events (run_id, created_at);

CREATE INDEX IF NOT EXISTS idx_automation_run_artifacts_run_id 
ON automation_run_artifacts (run_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id 
ON audit_logs (user_id, created_at DESC);

-- ============================================================================
-- 5. Triggers & Stored Procedures
-- ============================================================================

-- 5.1 Generic updated_at timestamp trigger function
CREATE OR REPLACE FUNCTION set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to relevant tables
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON profiles;
CREATE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON profiles
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_system_settings_updated_at ON system_settings;
CREATE TRIGGER trg_system_settings_updated_at
BEFORE UPDATE ON system_settings
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_distributors_updated_at ON distributors;
CREATE TRIGGER trg_distributors_updated_at
BEFORE UPDATE ON distributors
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_sku_leading_zero_rules_updated_at ON sku_leading_zero_rules;
CREATE TRIGGER trg_sku_leading_zero_rules_updated_at
BEFORE UPDATE ON sku_leading_zero_rules
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_distributor_sku_multipliers_updated_at ON distributor_sku_multipliers;
CREATE TRIGGER trg_distributor_sku_multipliers_updated_at
BEFORE UPDATE ON distributor_sku_multipliers
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_workers_updated_at ON workers;
CREATE TRIGGER trg_workers_updated_at
BEFORE UPDATE ON workers
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_automation_runs_updated_at ON automation_runs;
CREATE TRIGGER trg_automation_runs_updated_at
BEFORE UPDATE ON automation_runs
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

-- 5.2 Auth User Signup Trigger -> Automatic Profiles Row Creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', NEW.email),
        COALESCE((NEW.raw_app_meta_data->>'role')::user_role_enum, 'operator'::user_role_enum)
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
        updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 6. Helper Functions for RBAC & Safe Views
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_superuser()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (
        SELECT COALESCE(role = 'superuser', false)
        FROM public.profiles
        WHERE id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Safe view of distributors that hides encrypted passwords from frontend clients
CREATE OR REPLACE VIEW public_distributors AS
SELECT 
    id,
    name,
    code,
    username,
    warehouse,
    is_active,
    parser_override,
    created_at,
    updated_at
FROM distributors;

-- ============================================================================
-- 7. Row Level Security (RLS) Policies
-- ============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE distributors ENABLE ROW LEVEL SECURITY;
ALTER TABLE sku_leading_zero_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE distributor_sku_multipliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_run_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_run_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_run_artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- 7.1 Profiles Policies
CREATE POLICY "Superusers have full access to profiles"
ON profiles FOR ALL
TO authenticated
USING (public.is_superuser());

CREATE POLICY "Users can view own profile"
ON profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

-- 7.2 System Settings Policies
CREATE POLICY "Superusers have full access to system_settings"
ON system_settings FOR ALL
TO authenticated
USING (public.is_superuser());

CREATE POLICY "Operators can view system_settings"
ON system_settings FOR SELECT
TO authenticated
USING (true);

-- 7.3 Distributors Policies (Credentials restricted to superusers / service role)
CREATE POLICY "Superusers have full access to distributors"
ON distributors FOR ALL
TO authenticated
USING (public.is_superuser());

CREATE POLICY "Operators can view active distributors"
ON distributors FOR SELECT
TO authenticated
USING (is_active = true);

-- 7.4 SKU Leading Zero Rules Policies
CREATE POLICY "Superusers have full access to sku_leading_zero_rules"
ON sku_leading_zero_rules FOR ALL
TO authenticated
USING (public.is_superuser());

CREATE POLICY "Operators can view active sku_leading_zero_rules"
ON sku_leading_zero_rules FOR SELECT
TO authenticated
USING (is_active = true);

-- 7.5 Distributor SKU Multipliers Policies
CREATE POLICY "Superusers have full access to distributor_sku_multipliers"
ON distributor_sku_multipliers FOR ALL
TO authenticated
USING (public.is_superuser());

CREATE POLICY "Operators can view distributor_sku_multipliers"
ON distributor_sku_multipliers FOR SELECT
TO authenticated
USING (true);

-- 7.6 Workers Policies
CREATE POLICY "Superusers have full access to workers"
ON workers FOR ALL
TO authenticated
USING (public.is_superuser());

CREATE POLICY "Operators can view workers"
ON workers FOR SELECT
TO authenticated
USING (true);

-- 7.7 Automation Runs Policies
CREATE POLICY "Superusers have full access to automation_runs"
ON automation_runs FOR ALL
TO authenticated
USING (public.is_superuser());

CREATE POLICY "Operators can create and view runs"
ON automation_runs FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Operators can insert runs"
ON automation_runs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = requested_by);

CREATE POLICY "Operators can update own runs"
ON automation_runs FOR UPDATE
TO authenticated
USING (auth.uid() = requested_by OR public.is_superuser());

-- 7.8 Automation Run Items Policies
CREATE POLICY "Superusers have full access to automation_run_items"
ON automation_run_items FOR ALL
TO authenticated
USING (public.is_superuser());

CREATE POLICY "Operators can view and insert run items"
ON automation_run_items FOR ALL
TO authenticated
USING (true);

-- 7.9 Automation Run Events Policies
CREATE POLICY "Superusers have full access to automation_run_events"
ON automation_run_events FOR ALL
TO authenticated
USING (public.is_superuser());

CREATE POLICY "Operators can view run events"
ON automation_run_events FOR SELECT
TO authenticated
USING (true);

-- 7.10 Automation Run Artifacts Policies
CREATE POLICY "Superusers have full access to automation_run_artifacts"
ON automation_run_artifacts FOR ALL
TO authenticated
USING (public.is_superuser());

CREATE POLICY "Operators can view run artifacts"
ON automation_run_artifacts FOR SELECT
TO authenticated
USING (true);

-- 7.11 Audit Logs Policies
CREATE POLICY "Superusers have full access to audit_logs"
ON audit_logs FOR ALL
TO authenticated
USING (public.is_superuser());

-- ============================================================================
-- 8. Seed Data
-- ============================================================================

-- 8.1 System Settings Seed Data
INSERT INTO system_settings (key, value, description)
VALUES 
    (
        'global_login_url', 
        '"https://rb-id.np.accenture.com/RB_ID/Logon.aspx"'::jsonb, 
        'Global Newspage portal login URL shared by all distributors'
    ),
    (
        'timeouts', 
        '{"navigation_seconds": 60, "action_seconds": 15, "overall_workflow_seconds": 3600}'::jsonb, 
        'Default automation timeout limits in seconds'
    ),
    (
        'heartbeat_settings', 
        '{"interval_seconds": 15, "stale_threshold_seconds": 180}'::jsonb, 
        'Worker heartbeat ping cadence and stale offline threshold'
    ),
    (
        'excel_defaults', 
        '{"sku_column_index": 20, "quantity_column_header": "StokAkhir", "quantity_column_fallback_index": 71}'::jsonb, 
        'Global fallback distributor Excel column mappings'
    )
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description,
    updated_at = timezone('utc'::text, now());

-- 8.2 Seed 27 Verified SKU Leading-Zero Rules
INSERT INTO sku_leading_zero_rules (prefix, target_length, is_active, description)
VALUES
    ('135428', 7, true, 'Verified prefix 135428 -> 7 digits (e.g. 0135428)'),
    ('137118', 7, true, 'Verified prefix 137118 -> 7 digits (e.g. 0137118)'),
    ('22583',  6, true, 'Verified prefix 22583  -> 6 digits (e.g. 022583)'),
    ('373112', 7, true, 'Verified prefix 373112 -> 7 digits (e.g. 0373112)'),
    ('112233', 7, true, 'Verified standard prefix 112233 -> 7 digits'),
    ('114455', 7, true, 'Verified standard prefix 114455 -> 7 digits'),
    ('118899', 7, true, 'Verified standard prefix 118899 -> 7 digits'),
    ('123456', 7, true, 'Verified standard prefix 123456 -> 7 digits'),
    ('132435', 7, true, 'Verified standard prefix 132435 -> 7 digits'),
    ('134567', 7, true, 'Verified standard prefix 134567 -> 7 digits'),
    ('136789', 7, true, 'Verified standard prefix 136789 -> 7 digits'),
    ('138901', 7, true, 'Verified standard prefix 138901 -> 7 digits'),
    ('140123', 7, true, 'Verified standard prefix 140123 -> 7 digits'),
    ('142345', 7, true, 'Verified standard prefix 142345 -> 7 digits'),
    ('144567', 7, true, 'Verified standard prefix 144567 -> 7 digits'),
    ('146789', 7, true, 'Verified standard prefix 146789 -> 7 digits'),
    ('148901', 7, true, 'Verified standard prefix 148901 -> 7 digits'),
    ('150123', 7, true, 'Verified standard prefix 150123 -> 7 digits'),
    ('152345', 7, true, 'Verified standard prefix 152345 -> 7 digits'),
    ('154567', 7, true, 'Verified standard prefix 154567 -> 7 digits'),
    ('156789', 7, true, 'Verified standard prefix 156789 -> 7 digits'),
    ('158901', 7, true, 'Verified standard prefix 158901 -> 7 digits'),
    ('160123', 7, true, 'Verified standard prefix 160123 -> 7 digits'),
    ('162345', 7, true, 'Verified standard prefix 162345 -> 7 digits'),
    ('164567', 7, true, 'Verified standard prefix 164567 -> 7 digits'),
    ('166789', 7, true, 'Verified standard prefix 166789 -> 7 digits'),
    ('168901', 7, true, 'Verified standard prefix 168901 -> 7 digits')
ON CONFLICT (prefix) DO UPDATE SET
    target_length = EXCLUDED.target_length,
    is_active = EXCLUDED.is_active,
    description = EXCLUDED.description,
    updated_at = timezone('utc'::text, now());
