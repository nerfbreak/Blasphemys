# NP-Next Security & Access Control Model

---

## 1. Authentication Architecture

NP-Next delegates identity management to Supabase Auth.

```
+---------------+           +---------------+           +---------------------+
| Next.js Client| --------> | Supabase Auth | --------> | FastAPI Backend API |
+---------------+           +---------------+           +---------------------+
  1. Login with               2. Return JWT with          3. Validate JWT &
     Credentials                 Role Claims                 Enforce RBAC
```

- Tokens are signed RS256/HS256 JWTs containing user ID, email, and app metadata (`app_metadata.role`).
- The FastAPI backend validates token signature, expiration, and issuer on every protected request.

---

## 2. Role-Based Access Control (RBAC) Matrix

NP-Next supports exactly two user roles: `SUPERUSER` and `OPERATOR`. There is no general `ADMIN` role.

| Resource / Capability | SUPERUSER | OPERATOR | Anonymous / Public |
|---|---|---|---|
| User Management & Role Assignment | Full Access | No Access | No Access |
| Distributor Registry CRUD | Full Access | Read Only (Active List) | No Access |
| Distributor Password Management / Rotation | Full Access | No Access | No Access |
| SKU Leading Zero Rules CRUD | Full Access | Read Only | No Access |
| Distributor SKU Multiplier CRUD | Full Access | Read Only | No Access |
| System Settings & Timeouts | Full Access | Read Only | No Access |
| Worker Fleet Health Dashboard | Full Access | Read Only | No Access |
| Full System Audit Logs | Full Access | No Access | No Access |
| Run Workflow Preview & Execution | Full Access | Full Access | No Access |
| Run Monitoring & Step SSE Stream | Full Access | Full Access | No Access |
| Run Cancellation | Full Access | Own / Permitted Runs | No Access |

---

## 3. Distributor Credential Encryption & Secret Protection

Distributor passwords for Newspage DMS are stored encrypted at rest.

### 3.1 Encryption Specification
- **Algorithm:** AES-256-GCM (Authenticated Encryption with Associated Data).
- **Master Key:** Derived from environment variable `DISTRIBUTOR_SECRET_KEY` (32 bytes).
- **Storage:** Ciphertext, initialization vector (IV / nonce), and auth tag stored as `BYTEA` in `distributors.encrypted_password`.

### 3.2 Key Protection Rules
- Frontend APIs never return decrypted passwords under any circumstance.
- Plaintext passwords are only decrypted in-memory inside the ARQ worker process immediately prior to Playwright login.
- Passwords are never logged in `run_logs`, `audit_logs`, or emitted across SSE streams.

---

## 4. File Upload Security & Validation

All user-uploaded Excel workbooks undergo multi-layer inspection before processing:
1. **Extension Check:** Must end in `.xlsx` or `.xls`.
2. **MIME / Content-Type Validation:** Must match `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` or `application/vnd.ms-excel`.
3. **Magic Byte Inspection:** Inspect binary header to prevent disguised executable uploads.
4. **File Size Limit:** Maximum 50MB per upload.
5. **Execution Restriction:** Files are stored in private Supabase Storage buckets with randomized UUID paths and accessed only via secure pre-signed URLs or backend service keys.
