"""Tests for backend core security, config, schemas, and models."""

import os
import sys
import uuid
from datetime import datetime

# Adjust path to include backend root
backend_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if backend_path not in sys.path:
    sys.path.insert(0, backend_path)

from app.core.security import (
    encrypt_distributor_password,
    decrypt_distributor_password,
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token,
)
from app.models.domain import UserRole, RunStatus, WorkflowType, ComparisonStatus
from app.schemas.auth import UserResponse, TokenPayload
from app.schemas.distributor import DistributorCreate, DistributorResponse
from app.schemas.runs import RunItemComparison, RunResponse, RunCancellationRequest
from app.schemas.settings import SystemSettingsBase, SystemSettingsUpdate
from app.schemas.worker import WorkerHeartbeatCreate, WorkerHeartbeatResponse


def test_aes_gcm_roundtrip():
    """Verify AES-256-GCM encryption and decryption roundtrip."""
    print("Testing AES-256-GCM encryption/decryption...")
    test_key = b"01234567890123456789012345678901"  # 32 bytes
    plaintext = "SuperSecretDistributorPassword123!"

    encrypted = encrypt_distributor_password(plaintext, key=test_key)
    assert isinstance(encrypted, bytes), "Encrypted output must be bytes"
    assert len(encrypted) > 12, "Encrypted output must contain nonce + ciphertext + tag"
    assert encrypted != plaintext.encode(), "Ciphertext must not match plaintext"

    decrypted = decrypt_distributor_password(encrypted, key=test_key)
    assert decrypted == plaintext, (
        f"Decrypted text '{decrypted}' must match original '{plaintext}'"
    )

    # Test with default settings key
    encrypted_default = encrypt_distributor_password(plaintext)
    decrypted_default = decrypt_distributor_password(encrypted_default)
    assert decrypted_default == plaintext, (
        "Decrypted with default settings key must match"
    )
    print("  [OK] AES-256-GCM encryption and decryption roundtrip passed")


def test_password_hashing():
    """Verify password hashing and verification."""
    print("Testing PBKDF2 password hashing & verification...")
    pwd = "MyOperatorPassword@2026"
    hashed = hash_password(pwd)
    assert hashed.startswith("pbkdf2_sha256$"), "Hash must follow pbkdf2_sha256 format"
    assert verify_password(pwd, hashed) is True, "Valid password must verify"
    assert verify_password("WrongPassword", hashed) is False, (
        "Invalid password must fail verification"
    )
    print("  [OK] Password hashing & verification passed")


def test_jwt_tokens():
    """Verify JWT token creation and verification."""
    print("Testing JWT token generation and role extraction...")
    user_id = str(uuid.uuid4())
    token = create_access_token(
        subject=user_id,
        role=UserRole.SUPERUSER,
        email="superuser@npnext.com",
    )
    assert isinstance(token, str), "Token must be a string"
    payload = verify_access_token(token)
    assert payload is not None, "Payload must decode"
    assert payload["sub"] == user_id
    assert payload["role"] == "SUPERUSER"
    assert payload["app_metadata"]["role"] == "SUPERUSER"
    print("  [OK] JWT token generation and verification passed")


def test_models_and_enums():
    """Verify models, enums, and schemas."""
    print("Testing Pydantic models & enums...")
    # Check Roles
    assert UserRole.SUPERUSER.value == "SUPERUSER"
    assert UserRole.OPERATOR.value == "OPERATOR"
    assert len(UserRole) == 2, "Exactly two roles must exist"

    # Check Run Status
    assert RunStatus.QUEUED.value == "queued"
    assert RunStatus.RUNNING.value == "running"
    assert RunStatus.CANCELLING.value == "cancelling"
    assert RunStatus.COMPLETED.value == "completed"
    assert RunStatus.FAILED.value == "failed"
    assert RunStatus.CANCELLED.value == "cancelled"

    # Test Distributor Schema
    dist_create = DistributorCreate(
        name="PT Test Distributor",
        code="DIST-001",
        username="user_dist_01",
        warehouse="WH-MAIN",
        password="secret_password",
        is_active=True,
        stock_import_mapping={"sku_col": 20, "qty_col": 71},
    )
    assert dist_create.name == "PT Test Distributor"
    assert dist_create.stock_import_mapping["sku_col"] == 20

    # Test Run Comparison Item Schema
    item = RunItemComparison(
        sku="0135428",
        description="Sample Product",
        distributor_stock=80.0,
        newspage_stock=100.0,
        selisih=-20.0,
        status=ComparisonStatus.MISMATCH,
    )
    assert item.selisih == -20.0
    assert item.status == ComparisonStatus.MISMATCH

    # Test Worker schema
    worker = WorkerHeartbeatCreate(
        worker_id=uuid.uuid4(),
        hostname="worker-node-1",
    )
    assert worker.hostname == "worker-node-1"

    print("  [OK] Pydantic models & enums passed")


if __name__ == "__main__":
    print("=== Running Backend Core Tests ===")
    test_aes_gcm_roundtrip()
    test_password_hashing()
    test_jwt_tokens()
    test_models_and_enums()
    print("=== ALL BACKEND CORE TESTS COMPLETED SUCCESSFULLY ===")
