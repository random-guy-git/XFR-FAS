# XFR-FAS

### Explainable Face Recognition & Face Anti-Spoofing

**A modular academic research prototype for presentation-attack detection, liveness-gated face identification, and model-behaviour inspection.**

XFR-FAS explores a practical question in face-based systems: *before a system compares a face with an enrolled identity, how can it assess whether the input is a bona fide face rather than a presentation attack?*

The project brings together a single-frame RGB presentation-attack detection (PAD) path, ArcFace-based identity matching, encrypted identity-template storage, Grad-CAM diagnostics, a React/Vite interface, and separate feature-research and evaluation modules.

> **Project status:** The integrated application has been exercised locally by the project team. The React frontend has been published separately. The FastAPI backend is intentionally **not publicly deployed** at this stage because its current API does not implement authentication or authorization, and it handles sensitive biometric data. The public frontend should therefore be understood as a hosted interface, not as proof that the complete ML backend is available on the public internet.

---

## At a glance

| Area | Current implementation | Status / qualification |
|---|---|---|
| Frontend | React, Vite, JavaScript and CSS | Published separately as a frontend repository and Vercel site |
| API | Python, FastAPI and Uvicorn | Runs locally; not publicly exposed |
| Presentation-attack detection | Facenox MiniFASNetV2-SE through ONNX Runtime | Integrated single-frame RGB path |
| Identity representation | InsightFace `buffalo_l` / ArcFace embeddings | Integrated behind the PAD gate |
| Template storage | SQLite with Fernet-encrypted aggregate embeddings | Local research storage; key management is not production-grade |
| Explainability | Grad-CAM using a matching PyTorch checkpoint | Diagnostic only; interpretation depends on PyTorch/ONNX parity |
| Feature research | SAVP, SigLIP, PVTM, Bunny projector and Phi-3 status explanation | Separate exploratory pipeline; not the live PAD classifier |
| Evaluation | PAD, recognition and latency evaluation scripts/manifests | Evaluation framework exists; final held-out performance claims are not established in the supplied report |
| Deployment | Frontend hosted; backend local | Full public end-to-end deployment is pending security and infrastructure work |

## What the application does

The integrated application follows a deliberately gated sequence:

1. A user supplies an image or a captured webcam frame through the frontend.
2. The API validates and decodes the image.
3. Facenox detects a face and performs single-frame RGB PAD.
4. If there is no face, more than one face, or a spoof decision, identity extraction is stopped.
5. Only one face classified as `BONA_FIDE` proceeds to ArcFace embedding extraction.
6. The embedding is compared with compatible enrolled templates. The result is returned as a candidate or an unknown identity.
7. The API records an audit event. A separate E9 request can generate a Grad-CAM diagnostic for an eligible spoof sample.

The result `IDENTIFIED_CANDIDATE` is **not** an authorization decision. It is a research-prototype matching result.

## Architecture overview

```mermaid
flowchart TD
    U[User: image or webcam frame] --> FE[React + Vite frontend]
    FE -->|HTTP multipart request| API[FastAPI backend]
    API --> VAL[Upload validation and image decoding]
    VAL --> PAD[Facenox MiniFASNetV2-SE / ONNX Runtime]
    PAD --> G{Exactly one bona fide face?}
    G -->|No face| R1[NO_FACE]
    G -->|Multiple faces| R2[MULTIPLE_FACES]
    G -->|Spoof| R3[SPOOF_REJECTED]
    G -->|Yes| ARC[InsightFace buffalo_l / ArcFace]
    ARC --> MATCH[Embedding comparison]
    MATCH --> VAULT[(SQLite + Fernet-encrypted templates)]
    MATCH --> OUT[IDENTIFIED_CANDIDATE or UNKNOWN_IDENTITY]
    R1 --> RESP[API response + audit event]
    R2 --> RESP
    R3 --> RESP
    OUT --> RESP
    RESP --> FE
    R3 -. optional diagnostic .-> CAM[E9 Grad-CAM / PyTorch checkpoint]
    CAM --> IMG[Explanation artifact]
```

The live RGB application is distinct from the exploratory SAVP/SigLIP/PVTM feature pipeline and the separate RGB-depth-NIR research direction. Those branches are not silently substituted into the production-style PAD route.

For more detail, see [Architecture](docs/ARCHITECTURE.md), [Research Modules](docs/RESEARCH_MODULES.md), and [API Reference](docs/API_REFERENCE.md).

## Repository contents and publication boundary

The full local project is larger than the frontend-only GitHub repository currently published. The current public repository contains the React/Vite frontend. Backend source, research modules, model assets, local evaluation artifacts, and biometric storage have not all been published together as a single public monorepo.

The repository guide distinguishes:

- source modules intended for version control;
- external code and model assets that must be pinned and license-checked;
- generated artifacts and local-only data that must remain excluded;
- components described in the project report but not visible in the supplied directory-tree snapshot.

See [Repository Structure](docs/REPOSITORY_STRUCTURE.md) before changing the repository layout or adding files.

## Local development

The application has been run locally in the project's Windows/Conda development environment. A reproducible cloud environment has not yet been finalized. The backend requirements file in the supplied source bundle is an *additive* requirements file for the existing environment; it is not a complete standalone lockfile for a clean Linux container.

### Backend

From the project root, in Anaconda Prompt:

```cmd
conda activate XFR-FAS
python -m pip install -r backend\requirements-backend.txt
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

Verify the local service:

- Health: <http://127.0.0.1:8000/api/health>
- Interactive API documentation: <http://127.0.0.1:8000/docs>

### Frontend

In a second terminal:

```cmd
cd frontend
npm install
```

Create a local-only `frontend/.env` file:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Then start Vite:

```cmd
npm run dev
```

The local frontend and API can communicate because the browser and backend are running on the same development machine. Do **not** commit `.env` files. Vite variables prefixed with `VITE_` are embedded into browser-visible code and must never contain secrets.

See [Local Development](docs/LOCAL_DEVELOPMENT.md) for the environment details and verification workflow.

## API surface

The current FastAPI source defines the following routes:

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/health` | Model/runtime readiness and provider information |
| `POST` | `/api/antispoof/image` | PAD on an uploaded image |
| `POST` | `/api/antispoof/frame` | PAD on a single captured frame |
| `POST` | `/api/identity/enroll` | Five-sample, PAD-gated enrollment |
| `POST` | `/api/identity/recognize` | Legacy 1:1 verification against a claimed identity ID |
| `POST` | `/api/identity/identify` | Automatic 1:N candidate search |
| `POST` | `/api/explain/spoof` | Re-checks a spoof frame and requests E9 Grad-CAM |
| `GET` | `/api/identities` | Lists identity metadata |
| `GET` | `/api/audit` | Lists recent audit events |

All routes currently lack application-level authentication and authorization. This is one of the reasons the backend is kept local. See [API Reference](docs/API_REFERENCE.md) and [Security & Deployment Status](docs/SECURITY_AND_DEPLOYMENT.md).

## Evaluation and limitations

The project includes an evaluation layout for bona fide samples, print attacks, screen-replay attacks, enrolled probes, and unknown probes, with manifests, prediction files and metric scripts. The report describes software integration tests using mocked PAD, recognition and vault components. Those tests validate API/control-flow behaviour, not biometric accuracy.

No project-specific held-out PAD accuracy, APCER, BPCER, ACER, recognition Rank-1, FPIR/FNIR, or calibrated recognition threshold is claimed here. The default ArcFace cosine threshold (`0.45`) is explicitly provisional and uncalibrated. The default PAD threshold (`0.5`) is an operating configuration, not a published accuracy result.

The live PAD route processes individual RGB frames. It does not implement temporal challenge-response liveness. Grad-CAM is a model diagnostic, not a causal explanation or pixel-level spoof mask. See [Evaluation](docs/EVALUATION.md) and [Known Limitations](docs/PROJECT_STATUS.md).

## Why the backend is not publicly deployed

The backend is a local academic research API, not a public production service. In the supplied implementation:

- API routes do not authenticate callers or establish user identity.
- Routes do not enforce role-based or resource-level authorization.
- Identity enrollment, identification, identity listing and audit retrieval are exposed without an application access-control layer.
- Explanation files are served through a static mount and are not protected by user-level authorization.
- The Fernet vault key is stored as a local file next to the SQLite identity database by default; this is not a production key-management design.
- Biometric consent, capture-session integrity, retention/deletion procedures, abuse controls and a production incident process still need to be designed and implemented.

CORS is not authentication. Restricting browser origins does not stop scripts, command-line clients or other servers from calling an unauthenticated API. Until the backend has an adequate security boundary, it will remain local-only. The deployed frontend is not an exception to this rule.

A deployment-readiness checklist is maintained in [Security & Deployment Status](docs/SECURITY_AND_DEPLOYMENT.md).

## Responsible-use and research limitations

XFR-FAS is an academic prototype for controlled experiments with consented images. It is not a certified biometric product, an access-control system, or a substitute for human review and security engineering. A matching candidate must not be used to grant access or make consequential decisions.

Use only images and datasets for which the project team has appropriate consent and rights. Do not commit biometric samples, identity maps, raw model outputs containing personal data, SQLite databases, or encryption keys.

## Third-party components

The project builds on open-source code and pretrained models. Their licenses are not necessarily identical. In particular, the supplied model notice identifies the MiniFASNet ONNX artifact as Apache-2.0, while the InsightFace `buffalo_l` pretrained model pack is identified as restricted to non-commercial research unless separate rights are obtained. Review each upstream license and model card before redistributing weights or using the project commercially.

See [Third-Party Models & Notices](docs/THIRD_PARTY_MODELS_AND_LICENSES.md). No blanket license for every bundled model or external asset is implied by this documentation.

## Development transparency

The project was developed with AI-assisted coding tools and publicly available code, model implementations and research components. This documentation distinguishes integration work, experimental modules and upstream pretrained components rather than implying that all models were trained from scratch. Contributors should only claim implementation, testing and research work they can explain and reproduce.

## Documentation index

- [System Architecture](docs/ARCHITECTURE.md)
- [Repository Structure](docs/REPOSITORY_STRUCTURE.md)
- [Research Modules E1–E11](docs/RESEARCH_MODULES.md)
- [API Reference](docs/API_REFERENCE.md)
- [Local Development](docs/LOCAL_DEVELOPMENT.md)
- [Evaluation Protocol & Metrics](docs/EVALUATION.md)
- [Security & Deployment Status](docs/SECURITY_AND_DEPLOYMENT.md)
- [Third-Party Models & Licenses](docs/THIRD_PARTY_MODELS_AND_LICENSES.md)
- [Project Status & Roadmap](docs/PROJECT_STATUS.md)

---

*XFR-FAS — an inspectable research prototype, with a clear boundary between what works locally, what is experimental, and what still needs engineering before public deployment.*
