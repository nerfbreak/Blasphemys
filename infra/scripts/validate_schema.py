#!/usr/bin/env python3
"""
Validates infra/migrations/001_initial_schema.sql for:
- Required table definitions
- Triggers and functions
- Partial unique indexes
- Row-Level Security (RLS) policies
- Required seed data
"""

import sys
from pathlib import Path

REQUIRED_TABLES = [
    "profiles",
    "system_settings",
    "distributors",
    "sku_leading_zero_rules",
    "distributor_sku_multipliers",
    "workers",
    "automation_runs",
    "automation_run_items",
    "automation_run_events",
    "automation_run_artifacts",
    "audit_logs",
]

REQUIRED_INDEXES = [
    "idx_unique_active_distributor_run",
    "idx_worker_last_heartbeat",
    "idx_automation_runs_status",
    "idx_automation_runs_distributor",
    "idx_automation_run_items_run_id",
    "idx_automation_run_events_run_id",
    "idx_automation_run_artifacts_run_id",
    "idx_audit_logs_user_id",
]

REQUIRED_FUNCTIONS = [
    "set_updated_at_timestamp",
    "handle_new_user",
    "is_superuser",
]

REQUIRED_TRIGGERS = [
    "trg_profiles_updated_at",
    "trg_system_settings_updated_at",
    "trg_distributors_updated_at",
    "trg_sku_leading_zero_rules_updated_at",
    "trg_distributor_sku_multipliers_updated_at",
    "trg_workers_updated_at",
    "trg_automation_runs_updated_at",
    "on_auth_user_created",
]

REQUIRED_SEED_KEYS = [
    "global_login_url",
    "timeouts",
    "heartbeat_settings",
    "excel_defaults",
]

REQUIRED_SEED_PREFIXES = [
    "135428",
    "137118",
    "22583",
    "373112",
]


def validate_schema(sql_file_path: Path) -> bool:
    if not sql_file_path.exists():
        print(f"Error: SQL migration file not found at {sql_file_path}")
        return False

    content = sql_file_path.read_text(encoding="utf-8")
    errors = []

    # 1. Check Tables
    for table in REQUIRED_TABLES:
        pattern = f"CREATE TABLE IF NOT EXISTS {table}"
        if pattern not in content:
            errors.append(f"Missing table definition: {table}")

    # 2. Check Partial Unique Index
    if (
        "idx_unique_active_distributor_run" not in content
        or "WHERE status IN ('queued', 'running', 'cancelling')" not in content
    ):
        errors.append(
            "Missing or malformed partial unique index: idx_unique_active_distributor_run"
        )

    for idx in REQUIRED_INDEXES:
        if idx not in content:
            errors.append(f"Missing index definition: {idx}")

    # 3. Check Functions
    for func in REQUIRED_FUNCTIONS:
        if func not in content:
            errors.append(f"Missing function definition: {func}")

    # 4. Check Triggers
    for trg in REQUIRED_TRIGGERS:
        if trg not in content:
            errors.append(f"Missing trigger definition: {trg}")

    # 5. Check RLS enablement for all tables
    for table in REQUIRED_TABLES:
        rls_pattern = f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;"
        if rls_pattern not in content:
            errors.append(f"Missing RLS enablement for table: {table}")

    # 6. Check Seed Data
    for key in REQUIRED_SEED_KEYS:
        if key not in content:
            errors.append(f"Missing seed setting key: {key}")

    for prefix in REQUIRED_SEED_PREFIXES:
        if prefix not in content:
            errors.append(f"Missing seed SKU prefix: {prefix}")

    # 7. Check Forbidden architectural anti-patterns
    if "EXCLUDE_PREFIX" in content:
        errors.append("Forbidden EXCLUDE_PREFIX found in schema!")

    if errors:
        print("Schema validation failed with errors:")
        for err in errors:
            print(f" - {err}")
        return False

    print("Schema validation passed successfully.")
    return True


if __name__ == "__main__":
    repo_root = Path(__file__).resolve().parent.parent.parent
    migration_path = repo_root / "infra" / "migrations" / "001_initial_schema.sql"
    success = validate_schema(migration_path)
    sys.exit(0 if success else 1)
