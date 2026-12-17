# System Architecture

This document describes the architecture of XFR-FAS as implemented in the supplied project materials. It separates the integrated live RGB application from the supporting feature-research and multimodal research tracks.

## 1. Architectural goals

The integrated application is organized around four ideas:

1. **Gate identity processing behind PAD.** A face embedding is not extracted for an input that is rejected as spoof, has no detected face, or contains multiple faces.
2. **Keep responsibilities modular.** The frontend, API orchestration, PAD runtime, recognition runtime, encrypted template store and explanation utility have separate responsibilities.
3. **Make decisions inspectable.** The API reports structured outcomes, raw model scores, timings and audit events where available.
4. **Avoid overstating research results.** A working software path, an executable feature pipeline and a measured biometric performance result are different kinds of evidence.

## 2. High-level system view

```mermaid
flowchart LR
    subgraph Client[Browser client]
      UI[React + Vite]
      CAM[Image upload / camera capture]
    end
    subgraph Service[Local FastAPI service]
      ROUTER[HTTP routes]
      VALIDATE[Validate and decode image]
      ENGINE[LivenessGatedEngine]
      AUDIT[Audit event writer]
    end
    subgraph ML[ML components]
      PAD[Facenox MiniFASNetV2-SE / ONNX]
      ARC[InsightFace buffalo_l / ArcFace]
      CAM2[E9 Grad-CAM / PyTorch]
    end
    subgraph STORE[Local state]
      DB[(SQLite identities + audit events)]
      KEY[Local Fernet key file]
      EXP[Generated explanation files]
    end
    CAM --> UI --> ROUTER --> VALIDATE --> ENGINE
    ENGINE --> PAD
    ENGINE -->|BONA_FIDE, exactly one face| ARC
    ENGINE -->|Rejected / ambiguous| ROUTER
    ARC --> DB
    DB --- KEY
    ROUTER --> AUDIT --> DB
    ROUTER -->|Optional spoof diagnostic| CAM2 --> EXP
    ROUTER --> UI
```

The code currently runs as a local service. The public Vercel frontend is a separate static deployment. The public frontend does not gain access to the developer's `127.0.0.1` backend: that address points to the visitor's own machine.

## 3. Integrated request lifecycle

### 3.1 Input and validation

The frontend submits an image or a captured frame as `multipart/form-data`. The API reads the upload with a configured size ceiling, decodes it with OpenCV and rejects invalid or oversized inputs. The source defaults to a 10 MB upload limit (clamped in code) and rejects decoded images above 25 megapixels.

### 3.2 Face detection and presentation-attack detection

The integrated PAD adapter is based on Facenox MiniFASNetV2-SE running through ONNX Runtime. It operates on a single RGB image/frame at a time. The backend maps the PAD result to one of these broad states:

- `NO_FACE`: no face was detected;
- `MULTIPLE_FACES`: more than one face was detected;
- `BONA_FIDE`: exactly one detected face passed the configured PAD decision;
- `SPOOF` / `SPOOF_REJECTED`: the detected face was classified as a presentation attack.

The returned Facenox score fields are raw model outputs. They are not calibrated probabilities.

### 3.3 Recognition gate

Only a `BONA_FIDE` result with exactly one face proceeds to ArcFace embedding extraction. The recognition implementation uses InsightFace's `buffalo_l` model pack. The recognition helper aligns the detected face using the recognition model's detection path and checks correspondence with the PAD face bounding box.

The gate exists to prevent an image rejected by PAD from being sent to identity comparison. It does not prove that the PAD model is robust to every presentation attack.

### 3.4 Enrollment

The enrollment endpoint accepts exactly five separately submitted image files and a display name. Each file independently passes the PAD gate as one bona fide face before ArcFace embedding extraction. The five embeddings are normalized, averaged and normalized again to create one aggregate template. The template is encrypted using Fernet and saved in SQLite.

The API does not persist the raw uploaded enrollment images as part of this flow. This does not remove the need for consent, secure request handling, retention policy or protection of derived biometric templates.

The API cannot prove that five uploaded files represent five independent capture events. A stronger enrollment protocol would require a server-issued challenge and a session design that binds submitted captures to that challenge.

### 3.5 1:1 verification and 1:N identification

- **1:1 verification** compares a PAD-approved probe embedding with a template selected by the caller-supplied `identity_id`.
- **1:N identification** compares a PAD-approved probe embedding against compatible enrolled templates and returns a ranked candidate list.

The current default cosine threshold is `0.45`, explicitly marked `PROVISIONAL_NOT_CALIBRATED`. A candidate match is a research output, not an authorization decision. Similarity is not a probability.

### 3.6 Audit records

The backend attempts to record events such as PAD outcomes, enrollment, rejected requests and identity matching results. Audit write failures are logged without hiding the original API result. Audit events can contain identity references and outcome metadata; access to them therefore requires protection.

### 3.7 Grad-CAM diagnostic

For an eligible spoof sample, the API can re-run PAD, invoke the E9 command-line utility and return URLs for the generated heatmap and overlay. E9 uses a PyTorch checkpoint because an ONNX inference graph is not directly differentiable in the same way. The explanation should be described as corresponding to the ONNX model decision only when PyTorch/ONNX parity is verified on the same preprocessed input. Otherwise, it is a checkpoint diagnostic. Grad-CAM is not causal proof or a pixel-level spoof segmentation mask.

## 4. Research tracks versus the live application

The project contains multiple stages, but they do not all participate in the same real-time inference route.

| Track | Components | Role |
|---|---|---|
| Integrated live RGB application | E7, E8, E9, E10 | PAD-gated recognition, local API and visual diagnostic |
| Feature-research pipeline | E1–E6 | SAVP representation, SigLIP tokens, token masking, projector compatibility, status explanation and face geometry utilities |
| Multimodal PAD research | E11, as described in the project report | Separate RGB/depth/NIR training and ablation path; not connected to the live route |
| Evaluation | E12 / `evaluation/` | Manifests, predictions and metric scripts for controlled testing |

The E1–E4 feature pipeline is not itself a trained or calibrated PAD classifier. The E5 language-model component summarizes numerical pipeline metadata and is intentionally constrained to avoid making a live/spoof decision. E11 is a separate offline research baseline and should not be presented as the deployed live PAD engine.

## 5. Deployment boundary

The frontend has been published separately, but the backend remains local. The backend's current API has no authentication or authorization layer, and local identity storage uses a key file alongside the SQLite vault by default. Exposing it publicly would allow unauthenticated callers to invoke biometric endpoints and access identity/audit metadata. This is not an acceptable boundary for biometric data.

A production deployment would need, at minimum, caller authentication, route/resource authorization, secure key management, protected persistent storage, explicit consent and retention controls, rate limiting, observability, deployment-specific CORS, and a reviewed biometric evaluation protocol. See [Security & Deployment Status](SECURITY_AND_DEPLOYMENT.md).
