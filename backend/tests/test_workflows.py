"""Live HTTP and SQLite checks against disposable directories and synthetic accounts."""
import base64
import concurrent.futures
import json
import os
from pathlib import Path
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time
import unittest
from contextlib import closing
from datetime import datetime, timedelta, timezone
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from uuid import uuid4

from jose import jwt

ROOT = Path(__file__).resolve().parents[1]
PASSWORD = "CampusVoice-Demo-2026"
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=")
SECRET = "synthetic-test-key-" * 4


class LivePortal(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.directory = tempfile.TemporaryDirectory(prefix="campusvoice-test-")
        cls.addClassCleanup(cls.directory.cleanup)
        cls.env = {**os.environ, "CAMPUSVOICE_DATA_DIR": cls.directory.name, "CAMPUSVOICE_JWT_SECRET": SECRET,
                   "CAMPUSVOICE_ORIGINS": "http://127.0.0.1:5173"}
        with socket.socket() as server:
            server.bind(("127.0.0.1", 0))
            cls.port = server.getsockname()[1]
        cls.base = f"http://127.0.0.1:{cls.port}"
        cls.db_path = Path(cls.directory.name) / "campusvoice.db"
        cls.seed()
        cls.addClassCleanup(cls.stop_api)
        cls.start_api()
        cls.departments = {d["name"]: d["id"] for d in cls.call(
            "GET", "/api/admin/departments", token=cls.login("admin"))[1]}
        cls.categories = {c["name"]: c["id"] for c in cls.call("GET", "/api/complaints/categories")[1]}

    @classmethod
    def seed(cls):
        return subprocess.run([sys.executable, "-m", "app.seed", "--demo"], cwd=ROOT, env=cls.env,
                              check=True, capture_output=True, text=True).stdout

    @classmethod
    def start_api(cls):
        cls.log = tempfile.TemporaryFile()
        cls.server = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1",
             "--port", str(cls.port), "--no-access-log"], cwd=ROOT, env=cls.env, stdout=cls.log, stderr=cls.log
        )
        for _ in range(100):
            if cls.server.poll() is not None:
                break
            try:
                if cls.call("GET", "/api/health")[0] == 200:
                    return
            except (URLError, TimeoutError):
                time.sleep(0.1)
        cls.log.seek(0)
        raise AssertionError(cls.log.read().decode(errors="replace"))

    @classmethod
    def stop_api(cls):
        if cls.server.poll() is None:
            cls.server.terminate()
            cls.server.wait(timeout=10)
        cls.log.close()

    @classmethod
    def call(cls, method, path, *, data=None, raw=None, token=None, headers=None):
        request = Request(cls.base + path, method=method, headers=headers or {})
        if data is not None:
            raw = json.dumps(data).encode()
            request.add_header("Content-Type", "application/json")
        if token:
            request.add_header("Authorization", "Bearer " + token)
        try:
            response = urlopen(request, raw, timeout=15)
        except HTTPError as error:
            response = error
        with response:
            body = response.read()
            if response.headers.get_content_type() == "application/json":
                body = json.loads(body)
            return response.status, body, response.headers

    @classmethod
    def login(cls, handle):
        response = cls.call("POST", "/api/auth/login", data={
            "email": f"{handle}@swsc.example.com", "password": PASSWORD})
        if response[0] != 200:
            raise AssertionError(response[:2])
        return response[1]["access_token"]

    def expect(self, status, method, path, **kwargs):
        actual, body, _ = self.call(method, path, **kwargs)
        self.assertEqual(actual, status, body)
        return body

    def create(self, token, title, *, description=None, category="Campus Facilities", restricted=False,
               anonymous=False, attachment=None, status=201):
        fields = {
            "title": title, "description": description or "Synthetic report about a college classroom fixture.",
            "category_id": self.categories[category], "location_text": "SWSC Academic Block",
            "is_restricted": str(restricted).lower(), "is_anonymous": str(anonymous).lower(),
        }
        if attachment is None:
            return self.expect(status, "POST", "/api/complaints", token=token, raw=urlencode(fields).encode(),
                               headers={"Content-Type": "application/x-www-form-urlencoded"})
        boundary = uuid4().hex
        body = b""
        for key, value in fields.items():
            body += f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode()
        body += (f'--{boundary}\r\nContent-Disposition: form-data; name="image"; filename="fixture.png"\r\n'
                 'Content-Type: image/png\r\n\r\n').encode() + attachment + f"\r\n--{boundary}--\r\n".encode()
        return self.expect(status, "POST", "/api/complaints", token=token, raw=body,
                           headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})

    def case_path(self, case):
        return f'/api/complaints/{case["id"]}'

    def test_a_registration_login_ownership_and_restart(self):
        payload = {"email": "qa-flow-a@swsc.example.com", "name": "Demo Student One", "password": PASSWORD}
        self.expect(422, "POST", "/api/auth/register", data={**payload, "role": "admin"})
        registered = self.expect(201, "POST", "/api/auth/register", data=payload)
        self.assertEqual(registered["user"]["role"], "citizen")
        self.expect(409, "POST", "/api/auth/register", data={**payload, "email": payload["email"].upper()})
        self.expect(401, "POST", "/api/auth/login", data={**payload, "password": "wrong"})
        token = self.login("qa-flow-a")
        case = self.create(token, "SWSC projector remote is missing", anonymous=True)
        self.assertRegex(case["reference_code"], r"^SWSC-\d{4}-[A-F0-9]{12}$")
        self.assertEqual(case["assigned_department"], "Facilities")
        self.assertIsNone(self.expect(200, "GET", self.case_path(case))["reporter_name"])
        owner_list = self.expect(200, "GET", "/api/complaints/mine", token=token)
        self.assertEqual([row["id"] for row in owner_list["items"]], [case["id"]])
        self.assertEqual(owner_list["status_totals"], {"pending": 1})
        same_name = self.expect(200, "GET", "/api/complaints/mine", token=self.login("student1"))
        self.assertNotIn(case["id"], [row["id"] for row in same_name["items"]])
        self.stop_api()
        self.assertIn("Demo seed skipped", self.seed())
        self.start_api()
        saved = self.expect(200, "GET", self.case_path(case), token=token)
        self.assertEqual(saved["reference_code"], case["reference_code"])
        self.assertEqual(len(saved["updates"]), 1)
        with closing(sqlite3.connect(self.db_path)) as connection:
            self.assertEqual(connection.execute("SELECT COUNT(*) FROM users").fetchone()[0], 8)

    def test_b_vote_switch_remove_duplicate_prevention_and_ranking(self):
        owner, first, second = map(self.login, ("student3", "student1", "student2"))
        left = self.create(owner, "Wilson fixture Alpha for student desks")
        right = self.create(owner, "Wilson fixture Beta for student desks")
        left_vote, right_vote = self.case_path(left) + "/vote", self.case_path(right) + "/vote"
        self.expect(401, "PUT", left_vote, data={"value": 1})
        self.expect(403, "PUT", left_vote, token=owner, data={"value": 1})
        self.expect(422, "PUT", left_vote, token=first, data={"value": True})
        first_vote = self.expect(200, "PUT", left_vote, token=first, data={"value": 1})
        self.assertEqual((first_vote["upvotes"], first_vote["downvotes"], first_vote["my_vote"]), (1, 0, 1))
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
            future_results = [pool.submit(self.call, "PUT", left_vote, token=first, data={"value": 1})
                              for _ in range(3)]
            for future in future_results:
                status, body, _ = future.result()
                self.assertEqual((status, body["upvotes"]), (200, 1))
        changed = self.expect(200, "PUT", left_vote, token=first, data={"value": -1})
        self.assertEqual((changed["upvotes"], changed["downvotes"], changed["my_vote"]), (0, 1, -1))
        reloaded = self.expect(200, "GET", self.case_path(left), token=first)
        self.assertEqual(reloaded["my_vote"], -1)
        self.stop_api()
        self.start_api()
        self.assertEqual(self.expect(200, "GET", self.case_path(left), token=first)["my_vote"], -1)
        removed = self.expect(200, "DELETE", left_vote, token=first)
        self.assertEqual((removed["upvotes"], removed["downvotes"], removed["my_vote"]), (0, 0, None))
        self.expect(200, "DELETE", left_vote, token=first)
        for route, token, value in ((left_vote, first, 1), (right_vote, first, 1), (right_vote, second, -1)):
            self.expect(200, "PUT", route, token=token, data={"value": value})
        with closing(sqlite3.connect(self.db_path)) as connection, connection:
            self.assertEqual(connection.execute("SELECT COUNT(*) FROM votes WHERE complaint_id = ?", (left["id"],)).fetchone()[0], 1)
            connection.execute("UPDATE complaints SET created_at = ? WHERE id IN (?, ?)",
                               ("2026-11-01 00:00:00", left["id"], right["id"]))
        ranked = "/api/complaints?sort=community&search=Wilson%20fixture&page_size=1"
        self.assertEqual(self.expect(200, "GET", ranked + "&page=1")["items"][0]["id"], left["id"])
        self.assertEqual(self.expect(200, "GET", ranked + "&page=2")["items"][0]["id"], right["id"])
        self.expect(200, "DELETE", right_vote, token=second)
        self.assertEqual(self.expect(200, "GET", ranked)["items"][0]["id"], right["id"])

    def test_c_department_resolution_timeline_and_notifications(self):
        owner, staff, other = map(self.login, ("student1", "facilities", "it"))
        case = self.create(owner, "SWSC B108 classroom door sticks")
        path = self.case_path(case)
        staff_queue = self.expect(200, "GET", "/api/complaints/queue?page_size=100", token=staff)
        self.assertIn(case["id"], [c["id"] for c in staff_queue["items"]])
        self.expect(403, "PATCH", path + "/status", token=other, data={"status": "acknowledged"})
        self.expect(403, "PATCH", path + "/status", token=owner, data={"status": "acknowledged"})
        self.expect(409, "PATCH", path + "/status", token=staff, data={"status": "resolved"})
        for status in ("acknowledged", "in_progress"):
            self.expect(200, "PATCH", path + "/status", token=staff, data={"status": status})
        self.expect(200, "POST", path + "/comment", token=staff, data={"message": "Synthetic repair scheduled."})
        self.expect(200, "PATCH", path + "/status", token=staff, data={"status": "resolved"})
        self.expect(409, "PATCH", path + "/status", token=staff, data={"status": "pending"})
        saved = self.expect(200, "GET", path, token=owner)
        self.assertIsNotNone(saved["resolved_at"])
        self.assertEqual([update["new_status"] for update in saved["updates"]],
                         ["pending", "acknowledged", "in_progress", None, "resolved"])
        self.assertEqual(saved["updates"][3]["message"], "Synthetic repair scheduled.")
        self.assertEqual(self.expect(200, "GET", path)["updates"], [])
        notifications = self.expect(200, "GET", "/api/notifications", token=owner)
        for_case = [n for n in notifications if n["complaint_id"] == case["id"]]
        self.assertEqual(len(for_case), 4)
        notification_path = f'/api/notifications/{for_case[0]["id"]}'
        self.expect(404, "PATCH", notification_path, token=self.login("student2"))
        self.assertIsNotNone(self.expect(200, "PATCH", notification_path, token=owner)["read_at"])

    def test_d_admin_departments_staff_and_analytics(self):
        admin = self.login("admin")
        student = self.login("student2")
        case = self.create(student, "SWSC classroom whiteboard mount request")
        path = self.case_path(case)
        before = self.expect(200, "GET", "/api/analytics", token=admin)
        self.expect(403, "GET", "/api/analytics", token=student)
        self.expect(403, "POST", "/api/admin/departments", token=student, data={"name": "Unauthorized"})
        office = self.expect(201, "POST", "/api/admin/departments", token=admin, data={"name": "Learning Access"})
        office_path = f'/api/admin/departments/{office["id"]}'
        self.expect(200, "PATCH", office_path, token=admin, data={"name": "Learning Services"})
        self.expect(409, "POST", "/api/admin/departments", token=admin, data={"name": "learning services"})
        staff = self.expect(201, "POST", "/api/admin/staff", token=admin, data={
            "name": "Synthetic Learning Officer", "email": "qa-office@swsc.example.com",
            "department_id": self.departments["IT Services"], "password": PASSWORD,
        })
        self.assertNotIn("hashed_password", staff)
        self.expect(200, "PATCH", f'/api/admin/staff/{staff["id"]}', token=admin, data={"department_id": office["id"]})
        self.expect(403, "PATCH", path + "/assignment", token=self.login("facilities"), data={"department_id": office["id"]})
        self.expect(409, "PATCH", path + "/assignment", token=admin, data={"department_id": self.departments["Student Support"]})
        reassigned = self.expect(200, "PATCH", path + "/assignment", token=admin, data={"department_id": office["id"]})
        self.assertEqual(reassigned["assigned_department"], "Learning Services")
        self.assertEqual(reassigned["priority_score"], case["priority_score"])
        after = self.expect(200, "GET", "/api/analytics", token=admin)
        self.assertEqual(after["total_complaints"], before["total_complaints"])
        self.assertEqual(after["by_department"]["Learning Services"], 1)
        self.assertEqual(after["department_performance"]["Learning Services"]["resolved"], 0)
        filtered = self.expect(200, "GET", "/api/complaints?department=Learning%20Services")
        self.assertEqual([item["id"] for item in filtered["items"]], [case["id"]])
        queue = self.expect(200, "GET", "/api/complaints/queue?search=whiteboard", token=self.login("qa-office"))
        self.assertEqual([item["id"] for item in queue["items"]], [case["id"]])
        self.assertEqual(after["by_department"]["Facilities"], before["by_department"]["Facilities"] - 1)
        self.expect(200, "PATCH", path + "/status", token=self.login("qa-office"), data={"status": "acknowledged"})

    def test_e_restricted_visibility_attachment_and_no_indirect_leaks(self):
        owner, outsider, ordinary_staff, support, admin = map(self.login, ("student1", "student2", "facilities", "support", "admin"))
        before = self.expect(200, "GET", "/api/analytics", token=admin)
        title = "Unique restricted witness marker"
        description = "Synthetic restricted grievance about a fictional campus advising event."
        restricted = self.create(owner, title, description=description, restricted=True, anonymous=True, attachment=PNG)
        path = self.case_path(restricted)
        self.assertEqual(restricted["assigned_department"], "Student Support")
        attachment = restricted["attachment_url"]
        self.assertFalse(restricted["can_vote"])
        self.assertIsNone(restricted["reporter_name"])
        self.assertEqual(self.expect(200, "GET", "/api/complaints?search=Unique%20restricted%20witness")["total"], 0)
        for token in (None, outsider, ordinary_staff):
            self.expect(404, "GET", path, token=token)
            self.expect(401 if token is None else 404, "GET", attachment, token=token)
        self.expect(404, "PUT", path + "/vote", token=outsider, data={"value": 1})
        self.expect(403, "PUT", path + "/vote", token=owner, data={"value": 1})
        self.expect(404, "PATCH", path + "/status", token=ordinary_staff, data={"status": "acknowledged"})
        self.assertEqual(self.expect(200, "GET", attachment, token=support), PNG)
        self.assertEqual(self.expect(200, "GET", attachment, token=owner), PNG)
        self.assertEqual(self.expect(200, "GET", attachment, token=admin), PNG)
        self.expect(200, "PATCH", path + "/status", token=support, data={"status": "acknowledged"})
        self.expect(409, "PATCH", path + "/assignment", token=admin, data={"department_id": self.departments["Facilities"]})
        self.assertEqual(self.expect(200, "GET", "/api/analytics", token=admin), before)
        public = self.create(outsider, title, description=description)
        self.assertIsNone(public["possible_duplicate_of"])
        lookup = f'/api/complaints/vote-state?ids={restricted["id"]}&ids={public["id"]}'
        self.assertEqual(self.expect(200, "GET", lookup, token=owner), {str(public["id"]): None})
        self.assertEqual(self.expect(200, "GET", lookup, token=outsider), {})
        self.expect(403, "GET", lookup, token=ordinary_staff)
        forced = self.create(owner, "Student welfare private synthetic case", category="Student Welfare")
        self.assertTrue(forced["is_restricted"])
        self.create(owner, "Invalid image fixture", attachment=b"not a png image", status=415)
        self.create(owner, "Oversized image fixture", attachment=PNG + bytes(5 * 1024 * 1024), status=413)

    def test_f_priority_duplicate_and_vote_isolation(self):
        owner, voter = map(self.login, ("student3", "student2"))
        low = self.create(owner, "A library study chair is missing", category="Library Services",
                          description="A table lacks one chair on the third floor.")
        urgent = self.create(owner, "Live wire near the SWSC west stairwell", category="Campus Safety",
                             description="A live wire hangs above the lower landing.")
        self.assertEqual((low["priority_score"], low["priority"]), (18, "low"))
        self.assertEqual((urgent["priority_score"], urgent["priority"]), (84, "critical"))
        for case, value in ((low, 1), (urgent, -1)):
            voted = self.expect(200, "PUT", self.case_path(case) + "/vote", token=voter, data={"value": value})
            self.assertEqual(voted["priority_score"], case["priority_score"])
        duplicate = self.create(owner, "Live wire near the SWSC west stairwell", category="Campus Safety",
                                description="A live wire hangs above the lower landing.")
        self.assertEqual((duplicate["possible_duplicate_of"], duplicate["duplicate_similarity"]), (urgent["id"], 100.0))

    def test_input_validation_cookie_cors_and_database_constraints(self):
        cookie_login = self.call("POST", "/api/auth/login", data={"email": "student1@swsc.example.com", "password": PASSWORD})
        cookie_header = cookie_login[2]["Set-Cookie"]
        self.assertIn("HttpOnly", cookie_header)
        self.assertIn("SameSite=strict", cookie_header)
        cookie = {"Cookie": cookie_header.split(";")[0]}
        self.expect(200, "GET", "/api/auth/me", headers=cookie)
        self.expect(403, "POST", "/api/auth/logout", headers=cookie)
        self.expect(204, "POST", "/api/auth/logout", headers={**cookie, "X-CampusVoice-Request": "1"})
        old = datetime.now(timezone.utc) - timedelta(hours=3)
        expired = jwt.encode({"sub": str(cookie_login[1]["user"]["id"]), "iss": "CampusVoice",
                              "exp": old}, SECRET, algorithm="HS256")
        self.expect(401, "GET", "/api/auth/me", token=expired)
        self.expect(401, "GET", "/api/auth/me", token="invalid.token.value")
        for origin, expected in (("http://127.0.0.1:5173", 200), ("https://unrelated.example.com", 400)):
            code, _, headers = self.call("OPTIONS", "/api/complaints", headers={
                "Origin": origin, "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "X-CampusVoice-Request",
            })
            self.assertEqual(code, expected)
            self.assertEqual(headers.get("Access-Control-Allow-Origin"), origin if expected == 200 else None)
        bad = self.expect(422, "POST", "/api/auth/register", data={
            "name": "Synthetic Login", "email": "qa-long@swsc.example.com", "password": "ø" * 40})
        self.assertNotIn("ø" * 40, json.dumps(bad, ensure_ascii=False))
        with closing(sqlite3.connect(self.db_path)) as connection:
            connection.execute("PRAGMA foreign_keys=ON")
            self.assertEqual(connection.execute("PRAGMA foreign_key_check").fetchall(), [])
            with self.assertRaises(sqlite3.IntegrityError):
                connection.execute("INSERT INTO votes(complaint_id, voter_id, value) VALUES (1, 1, 0)")
            with self.assertRaises(sqlite3.IntegrityError):
                connection.execute("INSERT INTO votes(complaint_id, voter_id, value) VALUES (999999, 1, 1)")
            digest = connection.execute("SELECT hashed_password FROM users WHERE email = ?",
                                        ("student1@swsc.example.com",)).fetchone()[0]
            self.assertTrue(digest.startswith("$2b$12$"))
            self.assertNotIn(PASSWORD, digest)

    def test_pending_owner_edit_and_withdraw(self):
        owner, outsider = map(self.login, ("student1", "student2"))
        case = self.create(owner, "A lecture podium lamp needs repair")
        path = self.case_path(case)
        edit = {"title": "Revised lecture podium lamp report", "description": "The switch is stuck in the off position."}
        self.expect(404, "PATCH", path, token=outsider, data=edit)
        self.expect(404, "DELETE", path, token=outsider)
        edited = self.expect(200, "PATCH", path, token=owner, data=edit)
        self.assertEqual(edited["title"], edit["title"])
        self.assertEqual(edited["reference_code"], case["reference_code"])
        self.expect(200, "PUT", path + "/vote", token=outsider, data={"value": 1})
        self.expect(409, "PATCH", path, token=owner, data=edit)
        self.expect(204, "DELETE", path, token=owner)
        self.assertEqual(self.expect(200, "GET", path, token=owner)["status"], "withdrawn")
        self.expect(404, "GET", path)
        self.assertEqual(self.expect(200, "GET", "/api/complaints?search=" + edit["title"].replace(" ", "%20"))["total"], 0)




    def test_public_discussion_and_moderation(self):
        owner, student, officer, admin = map(self.login, ("student1", "student2", "facilities", "admin"))
        complaint = self.create(owner, "Discussion test for a campus fan", anonymous=True)
        path = self.case_path(complaint)
        discussion = path + "/discussion"
        message = {"message": "Synthetic comment about classroom availability.", "is_anonymous": False}
        self.expect(401, "POST", discussion, data=message)
        self.expect(403, "POST", discussion, token=officer, data=message)
        self.expect(422, "POST", discussion, token=student, data={"message": "   "})
        self.expect(422, "POST", discussion, token=student, data={**message, "author_id": 1})
        first = self.expect(201, "POST", discussion, token=owner, data=message)
        self.assertEqual(first["display_name"], "Anonymous student")
        self.assertNotIn("author_id", first)
        second = self.expect(201, "POST", discussion, token=student, data=message)
        self.assertEqual(second["display_name"], "Demo Student Two")
        self.assertEqual(self.expect(200, "GET", discussion)["total"], 2)
        self.expect(200, "POST", path + "/comment", token=officer, data={"message": "Private facilities note."})
        self.assertEqual(self.expect(200, "GET", path)["updates"], [])
        self.assertEqual(self.expect(200, "GET", path)["comment_count"], 2)

        moderation_path = f'/api/admin/comments/{first["id"]}'
        self.expect(403, "PATCH", moderation_path, token=student, data={"hidden": True})
        self.expect(403, "GET", "/api/admin/comments", token=officer)
        hidden = self.expect(200, "PATCH", moderation_path, token=admin, data={"hidden": True})
        self.assertTrue(hidden["hidden"])
        self.assertIsNotNone(hidden["moderated_at"])
        hidden_queue = self.expect(200, "GET", "/api/admin/comments?state=hidden", token=admin)
        self.assertIn(first["id"], [item["id"] for item in hidden_queue["items"]])
        self.assertEqual(self.expect(200, "GET", discussion)["items"], [second])
        self.assertEqual(self.expect(200, "GET", path)["comment_count"], 1)

        self.stop_api()
        self.start_api()
        still_hidden = self.expect(200, "GET", discussion)
        self.assertEqual(still_hidden, {"total": 1, "items": [second]})
        restored = self.expect(200, "PATCH", moderation_path, token=admin, data={"hidden": False})
        self.assertFalse(restored["hidden"])
        self.assertEqual(self.expect(200, "GET", path)["comment_count"], 2)
        feed = self.expect(200, "GET", "/api/complaints?search=Discussion+test+for+a+campus+fan")
        self.assertEqual(feed["items"][0]["comment_count"], 2)

        private_case = self.create(owner, "Restricted discussion isolation fixture", restricted=True)
        private_path = self.case_path(private_case) + "/discussion"
        for requester in (None, owner, student, admin):
            self.expect(404, "GET", private_path, token=requester)
        self.expect(404, "POST", private_path, token=owner, data=message)
        for status in ("acknowledged", "in_progress", "resolved"):
            self.expect(200, "PATCH", path + "/status", token=officer, data={"status": status})
        self.expect(409, "POST", discussion, token=student, data=message)
        self.assertEqual(self.expect(200, "GET", discussion)["total"], 2)

    def test_study_profile_and_student_access_lifecycle(self):
        email = "qa-study-governance@swsc.example.com"
        profile = {"programme": "BCA", "semester": 3, "academic_year": 2}
        credentials = {"email": email, "password": PASSWORD}
        payload = {**credentials, "name": "Synthetic Study Student"}
        self.expect(422, "POST", "/api/auth/register", data={**payload, "study_profile": {**profile, "semester": True}})
        account = self.expect(201, "POST", "/api/auth/register", data={**payload, "study_profile": profile})
        self.assertEqual(account["user"]["study_profile"], profile)
        student_id = account["user"]["id"]
        token = account["access_token"]
        self.assertEqual(self.expect(200, "GET", "/api/auth/me", token=token)["study_profile"], profile)
        revised = {**profile, "semester": 4}
        self.expect(200, "PUT", "/api/auth/study-profile", token=token, data=revised)
        self.expect(422, "PUT", "/api/auth/study-profile", token=token, data={**revised, "user_id": 1})
        staff = self.login("facilities")
        self.expect(403, "PUT", "/api/auth/study-profile", token=staff, data=revised)

        case = self.create(token, "Preserved study account case")
        access = f"/api/admin/students/{student_id}/access"
        admin = self.login("admin")
        self.expect(403, "PATCH", access, token=token, data={"is_active": False})
        self.expect(403, "GET", "/api/admin/students", token=staff)
        directory = self.expect(200, "GET", "/api/admin/students?search=qa-study-governance", token=admin)
        self.assertEqual(directory["total"], 1)
        self.assertNotIn("study_profile", directory["items"][0])
        self.assertNotIn("session_version", directory["items"][0])
        staff_id = self.expect(200, "GET", "/api/auth/me", token=staff)["id"]
        self.expect(404, "PATCH", f"/api/admin/students/{staff_id}/access", token=admin, data={"is_active": False})

        self.assertFalse(self.expect(200, "PATCH", access, token=admin, data={"is_active": False})["is_active"])
        self.expect(401, "GET", "/api/auth/me", token=token)
        self.expect(401, "POST", "/api/auth/login", data=credentials)
        self.expect(401, "POST", self.case_path(case) + "/discussion", token=token, data={"message": "Should not post."})

        self.stop_api()
        self.start_api()
        self.expect(401, "POST", "/api/auth/login", data=credentials)
        self.assertTrue(self.expect(200, "PATCH", access, token=admin, data={"is_active": True})["is_active"])
        self.expect(401, "GET", "/api/auth/me", token=token)
        fresh = self.expect(200, "POST", "/api/auth/login", data=credentials)
        self.assertEqual(fresh["user"]["study_profile"], revised)
        new_token = fresh["access_token"]
        mine = self.expect(200, "GET", "/api/complaints/mine", token=new_token)
        self.assertEqual([item["id"] for item in mine["items"]], [case["id"]])
        self.expect(200, "PUT", "/api/auth/study-profile", token=new_token, data={})
        self.assertIsNone(self.expect(200, "GET", "/api/auth/me", token=new_token)["study_profile"])
