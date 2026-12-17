# Security & Deployment Status

## 1. Current deployment decision

**The FastAPI backend is intentionally not publicly deployed.** This is a security decision, not simply a hosting inconvenience.

The current API is a local research service. It initializes the PAD and recognition engines, accesses an encrypted identity vault, accepts biometric image uploads, creates identity templates, performs identity searches, returns identity metadata and audit events, and can write and serve explanation artifacts.

The supplied implementation does not establish who is calling the API and does not decide what that caller is allowed to do. A public deployment would therefore expose sensitive biometric operations and metadata to unauthenticated callers.

The frontend's public deployment is separate. Hosting the React/Vite bundle on Vercel does not publish the FastAPI backend and does not make the local API reachable from the internet.

## 2. Authentication and authorization are different

### Authentication: who is making the request?

Authentication verifies the caller's identity, for example through a managed identity provider, short-lived access token or authenticated session.

Without authentication, the backend cannot reliably distinguish an enrolled operator from an anonymous visitor or automated client.

### Authorization: what is this caller allowed to do?

Authorization checks whether an authenticated caller may perform a particular action on a particular resource. For this application, the distinction matters because viewing service health, submitting a PAD request, enrolling an identity, identifying a person, listing identity records, reading audit events and retrieving an explanation file are not equivalent privileges.

Adding login alone would not be enough. The backend must enforce permissions on every sensitive route and resource.

## 3. Current exposure in the supplied API

The current implementation defines the following routes without an application-level authentication/authorization dependency:

| Route | Data/action | Why it needs protection |
|---|---|---|
| `GET /api/health` | Service readiness and model/provider metadata | Lower sensitivity, but should be reviewed before public exposure |
| `POST /api/antispoof/image` | Upload and process a face image | Biometric input and inference resource consumption |
| `POST /api/antispoof/frame` | Upload and process a frame | Biometric input and inference resource consumption |
| `POST /api/identity/enroll` | Create encrypted biometric template | Sensitive enrollment action |
| `POST /api/identity/recognize` | Compare a probe with a selected template | Sensitive identity operation |
| `POST /api/identity/identify` | Search enrolled identities | Sensitive 1:N identification operation |
| `GET /api/identities` | Identity metadata | Reveals enrolled identity records/metadata |
| `GET /api/audit` | Audit history | May reveal identity references, outcomes and event details |
| `POST /api/explain/spoof` | Generate Grad-CAM artifact | Biometric image processing and resource-intensive subprocess |
| `/api/explanations/...` | Serve generated explanation files | Static mount is not protected by user-level authorization |

The FastAPI CORS middleware currently has default origins for local development. CORS is a browser policy, not an access-control system. It does not prevent `curl`, scripts, command-line clients or another server from calling a publicly reachable unauthenticated endpoint.

## 4. Sensitive data and key management

The E8 vault stores identity metadata and encrypted aggregate embeddings in SQLite. The Fernet key is needed to decrypt those embeddings. The documented default stores `identity_vault.key` next to `identities.sqlite3` for convenience.

Encryption at the record level is useful, but it does not make the storage design production-ready when the decryption key is colocated with the database and both reside in the same application filesystem. A public deployment needs a separate secret/key-management boundary, restricted filesystem access, encrypted persistent storage, backup/restore procedures and key rotation/recovery planning.

The enrollment API does not persist the raw uploaded images as part of its normal template-creation flow. However, the service still processes sensitive uploads in memory, derives biometric templates and writes audit records. Explicit consent, minimization, retention/deletion rules and access controls remain necessary.

The API also generates explanation artifacts under a configurable directory and mounts that directory under `/api/explanations`. These files may contain face crops and heatmaps and must not be treated as public static assets.

## 5. Other deployment gaps

Before public deployment, the following controls need implementation and review:

- authenticated callers and role/resource authorization;
- consent and a documented lawful-use policy for biometric processing;
- protected identity enrollment and deletion workflows;
- secure key storage outside the application directory;
- persistent storage with backup/restore and recovery testing;
- restricted access to audit records and explanation images;
- rate limiting, concurrency limits and abuse monitoring;
- upload validation, content limits and operational timeouts;
- production CORS allowlist for the exact frontend origin;
- TLS at the public edge and secure service-to-service configuration;
- structured logs without raw images, embeddings, tokens or secrets;
- dependency/model version pinning, checksums and license review;
- health checks, observability, alerting and incident response;
- data retention and deletion procedures;
- a measured biometric evaluation protocol with thresholds calibrated on validation data and frozen for test evaluation.

## 6. Safe deployment approach

A sensible path is incremental:

1. Keep the existing integrated backend local while documenting and testing it.
2. Build a reproducible Linux/container environment and test it locally before selecting a cloud instance.
3. Separate non-sensitive, stateless demonstration functionality from identity enrollment and gallery search.
4. If a public demo is needed before the secure backend exists, use approved prerecorded example outputs clearly labelled as demonstrations. Do not imply the browser is running live ML inference when it is not.
5. Implement authentication and route-level authorization before exposing real inference or identity functionality.
6. Use an external secret manager or platform secret facility for credentials and keys; do not bake them into the image or Git repository.
7. Use protected persistent storage for the encrypted database and explanation artifacts, with explicit retention limits.
8. Test the exact deployed build end-to-end, including negative authorization tests.

## 7. Deployment readiness checklist

### Security

- [ ] Authentication provider and session/token validation implemented.
- [ ] Authorization rules defined per route and per identity/resource.
- [ ] Identity, audit and explanation endpoints protected.
- [ ] Vault key moved to a separate secret/key-management boundary.
- [ ] Biometric consent, retention and deletion policy documented.
- [ ] Upload abuse controls, rate limits and request concurrency limits configured.
- [ ] CORS restricted to the exact deployed frontend origin.
- [ ] No raw biometric material or secrets in logs, repository or public artifacts.

### Runtime and infrastructure

- [ ] Complete Linux dependency lock generated and tested.
- [ ] Upstream code and model versions pinned.
- [ ] Model licenses and redistribution permissions reviewed.
- [ ] Model files downloaded/verified at build or startup using checksums.
- [ ] Container build succeeds from a clean state.
- [ ] Model initialization and inference work inside the container.
- [ ] CPU/RAM/storage requirements measured under representative load.
- [ ] Persistent database storage, backup and restore tested.
- [ ] Health checks, logs and monitoring configured.

### Validation

- [ ] Unit and API tests pass in the container.
- [ ] Real model inference tests pass with consented sample data.
- [ ] Negative authorization tests prove protected routes reject anonymous/unauthorized requests.
- [ ] Thresholds calibrated on a validation set and frozen before test evaluation.
- [ ] Held-out PAD and recognition metrics documented.
- [ ] Public frontend successfully calls the secured API over HTTPS.

## 8. What the current public URL means

The current Vercel deployment hosts the frontend bundle. The frontend's API client uses `VITE_API_BASE_URL` and falls back to `http://127.0.0.1:8000`. When a visitor opens the public Vercel site, `127.0.0.1` refers to that visitor's own computer, not the developer's laptop.

Until a secure public API exists and the Vercel environment variable points to it, the public site should be described as a frontend deployment or interface preview—not as a live public XFR-FAS inference service.
