import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple, Dict, Any
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
import base64
from jose import jwt, JWTError

from app.core.config import settings
from app.models.domain import UserRole


def encrypt_distributor_password(password: str, key: Optional[bytes] = None) -> bytes:
    """
    Encrypt distributor password using AES-256-GCM.
    Returns:
        bytes containing: 12-byte nonce + ciphertext + 16-byte auth tag.
    """
    if not password:
        return b""
    aes_key = key or settings.get_distributor_secret_key()
    aesgcm = AESGCM(aes_key)
    nonce = os.urandom(12)  # 96-bit standard nonce for GCM
    data = password.encode("utf-8")
    ciphertext = aesgcm.encrypt(nonce, data, None)
    return nonce + ciphertext


def decrypt_distributor_password(
    encrypted_data: bytes, key: Optional[bytes] = None
) -> str:
    """
    Decrypt distributor password encrypted with AES-256-GCM.
    Expects input bytes to have 12-byte nonce followed by ciphertext and tag.
    """
    if not encrypted_data or len(encrypted_data) < 12:
        return ""
    aes_key = key or settings.get_distributor_secret_key()
    aesgcm = AESGCM(aes_key)
    nonce = encrypted_data[:12]
    ciphertext = encrypted_data[12:]
    decrypted_bytes = aesgcm.decrypt(nonce, ciphertext, None)
    return decrypted_bytes.decode("utf-8")


def hash_password(password: str) -> str:
    """Hash a plaintext password using PBKDF2-HMAC-SHA256 (stdlib cryptography)."""
    salt = os.urandom(16)
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=100000,
    )
    key = kdf.derive(password.encode("utf-8"))
    return f"pbkdf2_sha256${salt.hex()}${key.hex()}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against stored PBKDF2-HMAC-SHA256 hash."""
    try:
        parts = hashed_password.split("$")
        if len(parts) != 3 or parts[0] != "pbkdf2_sha256":
            return False
        salt = bytes.fromhex(parts[1])
        expected_key = bytes.fromhex(parts[2])
        kdf = PBKDF2HMAC(
            algorithm=hashes.SHA256(),
            length=32,
            salt=salt,
            iterations=100000,
        )
        kdf.verify(plain_password.encode("utf-8"), expected_key)
        return True
    except Exception:
        return False


def create_access_token(
    subject: str,
    role: UserRole = UserRole.OPERATOR,
    email: Optional[str] = None,
    expires_delta: Optional[timedelta] = None,
) -> str:
    """Create signed JWT token with role claims."""
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )

    to_encode: Dict[str, Any] = {
        "sub": str(subject),
        "role": role.value if isinstance(role, UserRole) else str(role),
        "app_metadata": {
            "role": role.value if isinstance(role, UserRole) else str(role)
        },
        "exp": int(expire.timestamp()),
    }
    if email:
        to_encode["email"] = email

    encoded_jwt = jwt.encode(
        to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM
    )
    return encoded_jwt


def verify_access_token(token: str) -> Optional[Dict[str, Any]]:
    """Verify and decode JWT token, extracting claims."""
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        return payload
    except Exception:
        return None
