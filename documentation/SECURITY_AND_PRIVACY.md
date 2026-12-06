# Security and privacy

CampusVoice is a local academic prototype for synthetic data. Approval for institutional use, dependency remediation and operational controls would require separate work.

| Boundary | Current control |
| --- | --- |
| Passwords | Passlib bcrypt at cost 12 for new accounts. Validate the bcrypt 72-byte input limit. Registration requires at least 10 characters. Digest never appears in API responses. Known legacy elevated demo credentials are rejected. |
| JWT and secrets | HS256 with explicit algorithm, issuer, expiration and numeric subject checks. Tokens expire in two hours. The backend reloads role, assignment, account access and session version from the DB. An environment secret is optional for restart-stable tokens. Default uses a generated per-process key. |
| Browser session | HttpOnly, SameSite=Strict cookie under `/api`, with Secure available for HTTPS. Cookie-authenticated mutations require a custom header. Logout removes the cookie. Ordinary logout clears the browser cookie. A copied bearer token remains usable until expiry unless an administrator changes the student’s access state. |
| Role and department | Public registration always creates a student. Only admins create staff and assign departments. Backend owns all access decisions. Staff mutation rechecks current assignment and allowed state. |
| Ownership and anonymity | Reporter ID stays internal and powers My Complaints. Anonymous responses omit reporter names, including historical anonymous reports. Free text or a file can still reveal identity. |
| Restricted visibility | Authorized owner, assigned restricted-department officer, or admin. Other callers receive 404. Public search, voting, duplicate candidates, and every analytics endpoint exclude restricted records. |
| Discussion | Public, non-withdrawn cases can expose published student comments. Only students with active sessions can post on open cases. Author IDs stay out of the public response. Anonymous case owners stay anonymous in discussion, and an administrator can hide or restore comments. Official responses stay in the authorized timeline. |
| Student accounts | Optional study details are returned only to the signed-in account and omitted from the administrator directory. Student suspension and restoration change the session version. Only administrators can change student access. Existing cases and history remain. |
| Attachments | No static upload mount. Owner or authorized handler only. PNG/JPEG, signature and declared MIME checks, size limit, generated filename and download disposition. Existing unchecked files are served only when their name and signature meet current read checks. |
| Input and concurrency | Typed payloads, bounded fields, validation with sensitive input omitted from error bodies, SQLAlchemy parameter binding, vote FK/composite key/check constraint and serialized SQLite case writes. |
| Browser/network | Loopback bind for local launcher, same-origin proxy, explicit CORS origins for direct use, no-store API responses, nosniff and no-referrer headers. Launcher disables Uvicorn access logging and SQLAlchemy hides parameter values in database errors. |

## Prototype limits

- Self-registration establishes a local account, without campus enrollment verification or protections against mass registration. A shared demo password is used only for explicitly requested synthetic accounts.
- Local SQLite and uploads rely on operating system access controls. They have no application-level encryption, retention workflow or dedicated security audit log. File signatures do not provide malware scanning or metadata removal.
- There is no JWT refresh or per-token revocation service. Student suspension revokes prior sessions. There is no distributed throttling, password recovery, MFA or production incident response. Keep the demo on loopback with synthetic data.
- Installed Starlette and python-multipart versions have published denial-of-service advisories. The complaint request ceiling reduces input size and does not resolve all parser risks. Patched dependency installation and retesting were blocked by registry access. [Starlette advisory](https://github.com/advisories/GHSA-f96h-pmfr-66vw) · [python-multipart advisory](https://github.com/advisories/GHSA-pp6c-gr5w-3c5g)
- The tested python-jose pin also has published advisories. CampusVoice uses HS256 with a symmetric secret and signed JWTs. Review dependency reachability and update before wider use. The JWE and OpenSSH key advisory paths are outside the application’s configured token flow. [python-jose JWE advisory](https://github.com/advisories/GHSA-cjwg-qfpm-7377) · [python-jose algorithm advisory](https://github.com/advisories/GHSA-6c5p-j8vq-pqhj)

[Verification and advisory command results](TESTING_AND_VERIFICATION.md)
