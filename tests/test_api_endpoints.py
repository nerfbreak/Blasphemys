import unittest
import sys
from pathlib import Path
from uuid import uuid4
from fastapi.testclient import TestClient

# Add backend directory to sys.path
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

from app.main import app
from app.core.security import create_access_token
from app.models.domain import UserRole


class TestAPIEndpoints(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.operator_token = create_access_token(
            subject="00000000-0000-0000-0000-000000000001",
            role=UserRole.OPERATOR,
            email="operator@npnext.com",
        )
        self.superuser_token = create_access_token(
            subject="00000000-0000-0000-0000-000000000002",
            role=UserRole.SUPERUSER,
            email="superuser@npnext.com",
        )

    def test_healthz(self):
        resp = self.client.get("/healthz")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["status"], "ok")

    def test_auth_login_and_me(self):
        resp = self.client.post(
            "/api/v1/auth/login",
            json={"email": "operator@npnext.com", "password": "password123"},
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("access_token", data)
        self.assertEqual(data["user"]["role"], "OPERATOR")

        # Test /auth/me with bearer
        me_resp = self.client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {data['access_token']}"},
        )
        self.assertEqual(me_resp.status_code, 200)
        self.assertEqual(me_resp.json()["email"], "operator@npnext.com")

    def test_distributor_management_rbac(self):
        dist_payload = {
            "name": "PT Test Distributor",
            "code": "TEST-01",
            "username": "test_user",
            "password": "secret_password",
            "warehouse": "G01",
            "is_active": True,
        }

        # OPERATOR cannot create distributor (403)
        res_op = self.client.post(
            "/api/v1/distributors",
            json=dist_payload,
            headers={"Authorization": f"Bearer {self.operator_token}"},
        )
        self.assertEqual(res_op.status_code, 403)

        # SUPERUSER can create distributor (201)
        res_su = self.client.post(
            "/api/v1/distributors",
            json=dist_payload,
            headers={"Authorization": f"Bearer {self.superuser_token}"},
        )
        self.assertEqual(res_su.status_code, 201)
        created_dist = res_su.json()
        self.assertEqual(created_dist["name"], "PT Test Distributor")

        # List distributors
        list_res = self.client.get(
            "/api/v1/distributors",
            headers={"Authorization": f"Bearer {self.operator_token}"},
        )
        self.assertEqual(list_res.status_code, 200)
        self.assertGreaterEqual(len(list_res.json()), 1)

    def test_rules_endpoints(self):
        # List leading zeros
        res = self.client.get(
            "/api/v1/rules/leading-zeros",
            headers={"Authorization": f"Bearer {self.operator_token}"},
        )
        self.assertEqual(res.status_code, 200)

        # Create leading zero rule with superuser
        new_rule = {"prefix": "99", "target_length": 6, "is_active": True}
        res_create = self.client.post(
            "/api/v1/rules/leading-zeros",
            json=new_rule,
            headers={"Authorization": f"Bearer {self.superuser_token}"},
        )
        self.assertEqual(res_create.status_code, 201)

    def test_inventory_adjustment_preview_and_execute_lock(self):
        dist_id = str(uuid4())

        # Create distributor first
        self.client.post(
            "/api/v1/distributors",
            json={
                "name": "PT Lock Test",
                "code": "LOCK-01",
                "username": "lock_user",
                "password": "pwd",
                "warehouse": "G01",
                "is_active": True,
            },
            headers={"Authorization": f"Bearer {self.superuser_token}"},
        )

        # Preview
        preview_res = self.client.post(
            "/api/v1/workflows/inventory-adjustment/preview",
            data={"distributor_id": dist_id, "warehouse_override": "G01"},
            headers={"Authorization": f"Bearer {self.operator_token}"},
        )
        self.assertEqual(preview_res.status_code, 200)
        self.assertIsInstance(preview_res.json(), list)

        # Execute
        exec_payload = {
            "workflow_type": "inventory_adjustment",
            "distributor_id": dist_id,
            "config_snapshot": {"test": True},
        }
        exec_res1 = self.client.post(
            "/api/v1/workflows/inventory-adjustment/execute",
            json=exec_payload,
            headers={"Authorization": f"Bearer {self.operator_token}"},
        )
        self.assertEqual(exec_res1.status_code, 202)
        run_data = exec_res1.json()
        run_id = run_data["id"]

        # Concurrent execute on same distributor must fail with 409 DISTRIBUTOR_BUSY
        exec_res2 = self.client.post(
            "/api/v1/workflows/inventory-adjustment/execute",
            json=exec_payload,
            headers={"Authorization": f"Bearer {self.operator_token}"},
        )
        self.assertEqual(exec_res2.status_code, 409)
        self.assertEqual(
            exec_res2.json()["detail"]["error"]["code"], "DISTRIBUTOR_BUSY"
        )

        # Cancel run
        cancel_res = self.client.post(
            f"/api/v1/runs/{run_id}/cancel",
            json={"reason": "Testing cancellation"},
            headers={"Authorization": f"Bearer {self.operator_token}"},
        )
        self.assertEqual(cancel_res.status_code, 200)
        self.assertEqual(cancel_res.json()["status"], "cancelling")

    def test_sse_event_stream_endpoint(self):
        run_id = str(uuid4())
        resp = self.client.get(
            f"/api/v1/events/runs/{run_id}/stream",
            headers={"Authorization": f"Bearer {self.operator_token}"},
        )
        self.assertEqual(resp.status_code, 200)
        self.assertIn("text/event-stream", resp.headers["content-type"])
        self.assertIn("event: ping", resp.text)


if __name__ == "__main__":
    unittest.main()
