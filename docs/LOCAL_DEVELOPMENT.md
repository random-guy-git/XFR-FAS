# Local Development Guide

This guide records the local workflow used during development. It is not a cloud deployment recipe. The backend requirements file in the supplied source is additive: it assumes the existing `XFR-FAS` Conda environment already contains the model/runtime dependencies.

## 1. Development environment

The reported development setup is Windows 11, Anaconda/Conda, Python 3.12 in the `XFR-FAS` environment, VS Code, Node.js/npm and Git. The project has also been exercised on a Windows laptop with an NVIDIA RTX 4050. The integrated API health response shared during development reported `CPUExecutionProvider` for both PAD and recognition; GPU availability on the machine does not mean these particular ONNX sessions are running on CUDA.

Treat the above as the developer's observed setup, not as a minimum requirement or a reproducible environment specification.

## 2. Start the backend

Open Anaconda Prompt:

```cmd
conda activate XFR-FAS
cd /d "C:\Users\conta\OneDrive\Desktop\XFR-FAS"
python -m pip install -r backend\requirements-backend.txt
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

The application initializes its service during FastAPI lifespan startup. It attempts to initialize the Facenox PAD runtime, the ArcFace recognition runtime and the encrypted identity vault. If model initialization fails, the API can remain inspectable while inference routes return a service-unavailable response; check the terminal traceback and `/api/health`.

Open:

- `http://127.0.0.1:8000/api/health`
- `http://127.0.0.1:8000/docs`

## 3. Start the frontend

Open a second terminal:

```cmd
cd /d "C:\Users\conta\OneDrive\Desktop\XFR-FAS\frontend"
npm install
```

Create `frontend/.env` locally:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Then run:

```cmd
npm run dev
```

Open the local URL printed by Vite, commonly `http://localhost:5173`.

The frontend API client uses `VITE_API_BASE_URL` and falls back to `http://127.0.0.1:8000` if the variable is absent. That fallback is appropriate only when the browser and backend share the same development machine.

## 4. Build the frontend

```cmd
npm run build
```

The successful build observed during development produced `dist/`. A successful Vite build confirms that the frontend bundle compiles; it does not confirm that the remote API is reachable or that a public backend is deployed.

Linux hosting is case-sensitive. Import paths must match filenames exactly, including letter casing. For example, `./Xfr.css` and `./xfr.css` are different paths on Linux.

## 5. Backend tests

The project report records 22 backend API tests using mocked PAD, recognition and vault components. The full local tree lists `backend/tests/test_main.py`. These tests exercise API contracts and control flow, not real model accuracy.

The documented test command is:

```cmd
python -m pip install pytest httpx
python -m pytest backend\tests -v
```

If the local tree differs, inspect `backend/tests/` and the current test file before running the command.

## 6. Research module tests

Each stage has its own test directory and requirements notes. Use the relevant stage README and activate the project environment first. Avoid installing every stage's requirements file blindly: several files explicitly assume shared packages are already installed and warn against reinstalling PyTorch, NumPy or OpenCV.

## 7. Local identity data

The E8 identity vault defaults to:

```text
faceshield_e8/artifacts/identity/
├── identities.sqlite3
└── identity_vault.key
```

The database stores identity metadata and encrypted aggregate embeddings. The key is needed to decrypt templates. Do not commit, upload, email, or put these files in a public issue. The default arrangement stores the key beside the database for convenience and is not a production key-management design.

## 8. Troubleshooting notes

### `GET /favicon.ico` returns 404

This is a browser icon request, not an ML or API failure. It can be addressed by adding a favicon route/static asset later.

### Frontend reports it cannot connect to the backend

Check that Uvicorn is running, that the frontend `.env` points to the right API base URL, and that Vite was restarted after changing environment variables.

### The public Vercel site cannot reach `127.0.0.1:8000`

Expected behavior: `127.0.0.1` in a visitor's browser refers to the visitor's own computer. It does not reach the developer's machine. A publicly hosted frontend requires a secure, public API endpoint before live server inference can work.

### A build succeeds locally but fails on Vercel

Check path capitalization, missing imports, environment-specific assumptions and whether files were actually committed. Windows filesystems commonly hide case-only import mistakes that Linux builds reject.
