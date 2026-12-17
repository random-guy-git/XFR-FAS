# API Reference

The route descriptions below are taken from the supplied FastAPI `backend/app/main.py` and backend notes. They describe the **local research API**, not a publicly deployed service.

Base URL during local development:

```text
http://127.0.0.1:8000
```

Interactive documentation while the local backend is running:

```text
http://127.0.0.1:8000/docs
```

Upload routes use `multipart/form-data`. Unless otherwise noted, upload fields are decoded through OpenCV. The implementation supports images OpenCV can decode (documented formats include JPG/JPEG, PNG, BMP and WEBP), applies a default upload-size limit of 10 MB (clamped by code), and rejects decoded images larger than 25 megapixels.

> **Security warning:** The current routes do not require an authenticated caller or enforce authorization. Do not expose this API to the public internet in its current form. `GET /api/identities`, `GET /api/audit`, identity enrollment and explanation-file access are also unprotected in the supplied implementation.

## Endpoint summary

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Service and model readiness |
| POST | `/api/antispoof/image` | Single-image PAD |
| POST | `/api/antispoof/frame` | Single-frame PAD |
| POST | `/api/identity/enroll` | Five-sample liveness-gated enrollment |
| POST | `/api/identity/recognize` | Legacy 1:1 verification |
| POST | `/api/identity/identify` | Automatic 1:N identification |
| POST | `/api/explain/spoof` | E9 Grad-CAM diagnostic |
| GET | `/api/identities` | Identity metadata listing |
| GET | `/api/audit` | Recent audit events |
| GET | `/api/explanations/{...}` | Static generated explanation files mounted under `/api/explanations` |

## `GET /api/health`

Returns service readiness, whether the engines initialized, the PAD and recognition provider names, model-pack information and configured threshold metadata.

A successful local response has fields similar to:

```json
{
  "status": "ok",
  "ready": true,
  "engines_initialized": true,
  "pipeline": {
    "pad": "Facenox MiniFASNetV2-SE ONNX",
    "recognition": "buffalo_l",
    "pad_providers": ["CPUExecutionProvider"],
    "recognition_providers": ["CPUExecutionProvider"]
  },
  "identity_vault": "encrypted SQLite (Fernet templates)",
  "defaults": {
    "pad_threshold": 0.5,
    "match_threshold": 0.45,
    "match_threshold_status": "PROVISIONAL_NOT_CALIBRATED"
  }
}
```

The provider list reflects the runtime reported by the current process; it can differ between machines/configurations. The example above is illustrative of the local health output shared during development.

## `POST /api/antispoof/image`

**Form fields**

| Field | Required | Description |
|---|---|---|
| `file` | Yes | One image upload |
| `threshold` | No | PAD threshold; default `0.5`, constrained to greater than 0 and less than 1 |

Returns a status such as `BONA_FIDE`, `SPOOF`, `NO_FACE` or `MULTIPLE_FACES`, detected-face count, per-face PAD output and latency. The score fields are raw model outputs, not calibrated probabilities.

## `POST /api/antispoof/frame`

Uses the same fields and decision logic as `/api/antispoof/image`, but identifies the upload as a single captured frame. A frame is still one image. This endpoint does not calculate temporal liveness or aggregate evidence across a video sequence.

## `POST /api/identity/enroll`

**Form fields**

| Field | Required | Description |
|---|---|---|
| `display_name` | Yes | Display label, maximum 120 characters |
| `files` | Yes | Exactly five separate image uploads; the field name is repeated five times |
| `identity_id` | No | Optional caller-supplied ID; one is generated if omitted |
| `pad_threshold` | No | PAD threshold; default `0.5` |

Each sample must independently pass PAD as exactly one bona fide face. ArcFace then extracts an embedding. The backend aggregates the five embeddings and stores the encrypted template. A duplicate identity ID returns a conflict and does not overwrite the existing template.

The API says raw enrollment images are not stored by this endpoint. This does not make the overall process anonymous: identity labels, derived biometric templates and audit metadata remain sensitive. The API cannot verify that five uploaded samples represent five independent capture events.

## `POST /api/identity/recognize` — legacy 1:1 route

**Form fields**

| Field | Required | Description |
|---|---|---|
| `identity_id` | Yes | Previously enrolled identity ID |
| `file` | Yes | Verification image or single camera frame |
| `pad_threshold` | No | Default `0.5` |
| `match_threshold` | No | Default `0.45`; provisional and uncalibrated |

The route first loads the specified template, then runs PAD. If PAD rejects the image, recognition is not executed. A successful comparison returns `MATCH_CANDIDATE` or `NO_MATCH`. The response includes `authorization_decision: false`.

## `POST /api/identity/identify` — automatic 1:N route

**Form fields**

| Field | Required | Description |
|---|---|---|
| `file` | Yes | One image or captured frame |
| `pad_threshold` | No | Default `0.5` |
| `match_threshold` | No | Default `0.45`; provisional and uncalibrated |
| `top_k` | No | Number of top candidates, default 3, allowed range 1–10 |

The backend performs PAD first. Non-bona-fide or ambiguous outcomes stop before ArcFace. A bona fide single-face input is embedded and compared with templates compatible with the active recognition model pack. The response can be `IDENTIFIED_CANDIDATE`, `UNKNOWN_IDENTITY`, `NO_ENROLLED_IDENTITIES` or `NO_COMPATIBLE_TEMPLATES`, among other error/availability outcomes.

A candidate match is not an authorization decision. The API explicitly returns `authorization_decision: false` and labels the recognition threshold as `PROVISIONAL_NOT_CALIBRATED`.

## `POST /api/explain/spoof`

**Form fields**

| Field | Required | Description |
|---|---|---|
| `file` | Yes | The image/frame previously classified as a single-face spoof |

The endpoint re-runs PAD and only generates Grad-CAM when exactly one face is classified as spoof. It then invokes the E9 command-line utility, writes output artifacts and returns metadata plus URLs under `/api/explanations/`.

The returned `parity_verified` field indicates whether the PyTorch/ONNX outputs have matching argmax for the checked input. If parity is not verified, the heatmap must be described as a PyTorch-checkpoint diagnostic, not a confirmed explanation of the deployed ONNX decision.

## `GET /api/identities`

Returns identity metadata such as identity ID, display name, embedding dimension, model pack and creation time. It does not return the embedding vectors. Even metadata is sensitive and this route must be protected.

## `GET /api/audit`

Returns recent audit events. The `limit` query parameter defaults to 100 and is constrained between 1 and 500. Audit details can contain identity references, scores and outcomes, so this route must be access-controlled.

## Common response semantics

| Status | Meaning |
|---|---|
| `NO_FACE` | No face detected; identity recognition is skipped |
| `MULTIPLE_FACES` | More than one face; identity recognition is skipped |
| `SPOOF` / `SPOOF_REJECTED` | PAD rejected the detected face; identity recognition is skipped |
| `BONA_FIDE` | One face passed the PAD gate; not itself proof of identity |
| `MATCH_CANDIDATE` | 1:1 similarity meets current threshold; not authorization |
| `IDENTIFIED_CANDIDATE` | Best 1:N candidate meets current threshold; not authorization |
| `UNKNOWN_IDENTITY` | No enrolled candidate met the current threshold |
| `NOT_DETERMINED` | Used by the constrained E5 pipeline-status explanation, not the live PAD decision |

## Example local request

```bash
curl -X POST "http://127.0.0.1:8000/api/antispoof/image" \
  -F "file=@./consented-test-image.jpg" \
  -F "threshold=0.5"
```

Use only a consented, non-sensitive test image. Do not upload real biometric data to a public demonstration endpoint.
