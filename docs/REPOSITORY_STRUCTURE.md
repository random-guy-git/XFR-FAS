# Repository Structure & Source Map

This guide describes the full local XFR-FAS project tree shared for documentation, and clarifies what is currently published versus what should remain local or be reviewed before publication.

## 1. Publication status

The GitHub repository shown during the deployment walkthrough contains the **frontend only**. The complete local project has additional backend, research, evaluation and external-dependency directories. The directory map below describes the full local workspace, not a claim that every item is already present in the public GitHub repository.

Before turning the local workspace into a public monorepo, remove generated artifacts, private biometric data, local caches, virtual environments, secrets and unreviewed model weights. Do not add the local identity vault or the encryption key.

## 2. Full local project map

```text
XFR-FAS/
│
├── frontend/                         # React + Vite browser application
│   ├── public/                       # Static public assets (icons, favicon)
│   ├── src/
│   │   ├── assets/                   # Frontend image and static assets
│   │   ├── App.jsx                   # Top-level application entry/component
│   │   ├── App.css                   # App-level styling
│   │   ├── index.css                 # Global styles
│   │   ├── main.jsx                  # React entry point
│   │   └── xfr-fas/
│   │       ├── api.js                # FastAPI request client
│   │       ├── AppShell.jsx          # Application shell/navigation
│   │       ├── camera.js             # Browser camera helpers
│   │       ├── XfrApp.jsx            # Main XFR-FAS workflow UI
│   │       ├── Xfr.css               # Main workflow styling
│   │       └── xfr-workflow.css      # Additional workflow styling
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   └── .gitignore
│
├── backend/                          # FastAPI service
│   ├── app/
│   │   ├── __init__.py
│   │   └── main.py                  # API routes, lifecycle and orchestration
│   ├── tests/
│   │   └── test_main.py             # API tests (present in the full local tree)
│   ├── requirements-backend.txt     # Additive local-environment requirements
│   ├── run_backend.bat              # Windows local start helper
│   └── README_BACKEND.md             # Backend operating notes
│
├── faceshield_e1/                    # SAVP representation
│   ├── xfr_faceshield/
│   │   └── savp.py
│   ├── tests/
│   ├── README_E1.md
│   └── requirements-e1.txt
│
├── faceshield_e2/                    # SigLIP visual/text feature extraction
│   ├── xfr_faceshield_e2/
│   │   ├── cli.py
│   │   └── siglip_tower.py
│   ├── tests/
│   ├── README_E2.md
│   └── requirements-e2.txt
│
├── faceshield_e3/                    # Prompt-guided visual token masking
│   ├── xfr_faceshield_e3/
│   │   ├── cli.py
│   │   └── pvtm.py
│   ├── tests/
│   └── README_E3.md
│
├── faceshield_e4/                    # Multimodal projector utility
│   ├── xfr_faceshield_e4/
│   │   ├── extract_projector.py
│   │   ├── projector.py
│   │   └── run_projector.py
│   ├── tests/
│   ├── README_E4.md
│   └── requirements-e4.txt
│
├── faceshield_e5/                    # Constrained pipeline-status explanation
│   ├── xfr_faceshield_e5/
│   │   └── explain.py
│   ├── tests/
│   ├── README_E5.md
│   └── requirements-e5.txt
│
├── faceshield_e6/                    # Detection and five-point alignment tools
│   ├── xfr_faceshield_e6/
│   │   ├── cli.py
│   │   └── detector.py
│   ├── tests/
│   ├── README_E6.md
│   └── requirements-e6.txt
│
├── faceshield_e7/                    # Facenox RGB PAD integration
│   ├── xfr_faceshield_e7/
│   │   ├── antispoof.py
│   │   ├── facenox_backend.py
│   │   ├── pipeline.py
│   │   ├── metrics.py
│   │   ├── paths.py
│   │   ├── cli.py
│   │   ├── facenox_cli.py
│   │   ├── facenox_webcam.py
│   │   ├── webcam.py
│   │   └── diagnose.py
│   ├── tests/
│   ├── models/                       # Local model assets; review before publishing
│   ├── MODEL_NOTICE.md
│   ├── README_E7.md
│   └── requirements-e7.txt
│
├── faceshield_e8/                    # ArcFace and encrypted identity vault
│   ├── xfr_faceshield_e8/
│   │   ├── core.py
│   │   └── cli.py
│   ├── tests/
│   ├── README_E8.md
│   └── requirements-e8.txt
│   # Local-only at runtime: artifacts/identity/{identities.sqlite3, identity_vault.key}
│
├── faceshield_e9/                    # Grad-CAM diagnostic
│   ├── xfr_faceshield_e9/
│   │   ├── cli.py
│   │   ├── facenox_loader.py
│   │   ├── gradcam.py
│   │   └── parity.py
│   ├── tests/
│   ├── README_E9.md
│   ├── THIRD_PARTY_NOTICES.md
│   └── requirements-e9.txt
│
├── faceshield_e10/                   # Application/integration utilities
│   ├── app.py
│   ├── tests/
│   ├── README_E10.md
│   └── requirements-e10.txt
│
├── evaluation/                       # E12 evaluation workspace
│   ├── dataset/                      # Empty class folders / locally supplied dataset
│   ├── manifests/
│   │   ├── pad_test.csv
│   │   └── recognition_test.csv
│   ├── predictions/
│   │   ├── pad_predictions.csv
│   │   └── recognition_predictions.csv
│   ├── results/
│   │   ├── latency_metrics.json
│   │   ├── pad_metrics.json
│   │   └── recognition_metrics.json
│   ├── scripts/
│   │   ├── build_manifests.py
│   │   ├── collect_pad_predictions.py
│   │   ├── collect_recognition_predictions.py
│   │   ├── evaluate_latency.py
│   │   ├── evaluate_pad.py
│   │   └── evaluate_recognition.py
│   ├── README.md
│   └── requirements-evaluation.txt
│
├── external/                         # Locally cloned upstream dependency
│   └── face-antispoof-onnx/           # Facenox upstream repository; pin a commit/tag
│       ├── src/
│       ├── models/                    # Large external model assets; not ordinary source
│       ├── tests/
│       ├── scripts/
│       ├── docs/
│       └── LICENSE
│
├── artifacts/                        # Generated test outputs; do not publish raw biometrics
├── README.txt                        # Earlier project notes
├── README_BACKEND.md                 # Backend integration notes
├── requirements-test-console.txt
├── run_test_console.bat
└── xfr_test_console.py               # Manual research/test console
```

**Tree note:** The shared directory-tree snapshot shows E1–E10, `evaluation/`, and the external Facenox clone. The project report also describes E11 as a separate RGB/depth/NIR research package. Because an `faceshield_e11/` directory is not visible in the supplied tree snapshot, verify its actual path and files before documenting it as present in the public repository.

## 3. What each top-level area owns

### `frontend/`

Owns the browser experience: navigation, image/camera capture, enrollment and identification screens, API calls, result rendering and visual explanation display. It should not contain model weights, server secrets, biometric vault files or private environment variables.

### `backend/`

Owns request validation, runtime initialization, orchestration of PAD and recognition, identity vault access, audit events and the E9 explanation request. `main.py` is the current API composition point. The backend requirements file is intentionally additive for the existing Conda setup and must not be treated as a complete production dependency lock.

### `faceshield_e1` through `faceshield_e6`

Contain supporting visual-feature and image-geometry experiments. These stages help study representations, tokens, masking, projector compatibility, constrained textual summaries, and face alignment. They are not the active live PAD decision model.

### `faceshield_e7/`

Contains the Facenox PAD adapter and related image/webcam/diagnostic utilities. It forms the PAD stage used by the integrated backend.

### `faceshield_e8/`

Contains the liveness-gated ArcFace recognition engine and the encrypted SQLite identity vault. Runtime files under `artifacts/identity/` must remain private and excluded from Git.

### `faceshield_e9/`

Contains Grad-CAM generation and PyTorch/ONNX parity utilities. It depends on the appropriate upstream architecture and matching checkpoint.

### `faceshield_e10/`

Contains application integration utilities and supporting tests. The main browser application source is under `frontend/`; the integrated API is under `backend/`.

### `evaluation/`

Contains dataset folder conventions, CSV manifests, collected predictions and metric scripts. Dataset images and identity mappings must be separately governed and should not be placed in a public repository without rights and consent.

### `external/`

Contains a clone of the Facenox upstream repository. Treat it as a third-party dependency: pin a release/commit, retain its license and notices, and avoid accidentally committing its nested `.git` metadata or large weights as ordinary project code.

### `artifacts/`

Contains generated visualizations, model intermediates, per-case logs and outputs. It is useful for local analysis but should be selectively curated before publication. Any face images, embeddings, identifying metadata or raw model outputs that could reveal personal data must remain private.

## 4. Recommended public repository boundary

A future cleaned monorepo can contain the source, tests, documentation, reproducible dependency specifications and small approved demonstration assets. Keep the following out of version control:

- `frontend/.env` and all other `.env` files;
- `node_modules/`, `.venv/`, `__pycache__/`, `.pyc` files and build outputs;
- `artifacts/` containing face images, crops, embeddings, generated outputs or private metadata;
- `faceshield_e8/artifacts/identity/`, especially `identities.sqlite3` and `identity_vault.key`;
- datasets or identity maps unless rights, consent and de-identification are established;
- unreviewed `.pth`, `.pt`, `.onnx`, `.safetensors` and other model files;
- secrets, tokens, private certificates and machine-specific absolute paths;
- nested `.git` directories from external repositories.

Use `.gitignore` as a guardrail, then inspect `git status` and `git ls-files` before every first public push. `.gitignore` does not remove files that are already tracked or erase secrets from Git history.
