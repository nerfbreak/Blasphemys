import os
import re


def test_sql_schema_exists():
    schema_path = os.path.join(
        os.path.dirname(__file__), "..", "infra", "migrations", "001_initial_schema.sql"
    )
    assert os.path.exists(schema_path), "Migration SQL file missing"

    with open(schema_path, "r", encoding="utf-8") as f:
        sql = f.read()

    # Check core tables
    required_tables = [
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
    for table in required_tables:
        assert re.search(
            rf"CREATE TABLE IF NOT EXISTS {table}", sql, re.IGNORECASE
        ) or re.search(rf"CREATE TABLE {table}", sql, re.IGNORECASE), (
            f"Table {table} not created"
        )

    # Check partial unique index for distributor locking
    assert (
        "idx_unique_active_distributor_run" in sql
        or "idx_active_distributor_run" in sql
    ), "Active distributor lock index missing"
    assert (
        "status IN ('queued', 'running', 'cancelling')" in sql
        or "status IN ('queued','running','cancelling')" in sql
    )

    # Check global login URL seed
    assert "https://rb-id.np.accenture.com/RB_ID/Logon.aspx" in sql, (
        "Global login URL seed missing"
    )

    # Check SKU rules seed
    assert "0135428" in sql
    assert "0373112" in sql


if __name__ == "__main__":
    test_sql_schema_exists()
    print("Schema tests passed!")
