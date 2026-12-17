# Project Status & Roadmap

This page separates verified implementation state from work that remains experimental or is required before public deployment.

## Current status snapshot

| Area | Status | Evidence / qualification |
|---|---|---|
| React/Vite frontend | Implemented and built | Local production build succeeded; frontend pushed to GitHub and deployed separately on Vercel |
| Local FastAPI service | Implemented and running locally | Developer reports successful startup, `/api/health`, `/docs` and local end-to-end workflow |
| PAD engine initialization | Working locally | Health response reported Facenox MiniFASNetV2-SE ONNX initialized |
| Recognition engine initialization | Working locally | Health response reported InsightFace `buffalo_l` initialized |
| Local image/frame inference | Tested by developer | Developer reports the complete local application workflow is functioning |
| Enrollment and identification | Implemented in API | Uses the encrypted local SQLite vault; public exposure blocked pending security work |
| E9 Grad-CAM | Implemented as diagnostic | Requires matching PyTorch checkpoint and parity validation to support ONNX-decision explanation claim |
| E1–E6 research features | Source and tests visible in project tree | Separate feature/image research modules; not the live PAD classifier |
| E11 multimodal path | Described in project report | Separate research branch; not connected to live RGB route; verify exact source path in current tree |
| E12 evaluation framework | Evaluation folder present | Manifests, prediction files and metric scripts; final held-out performance values not established in supplied report |
| Public backend service | Not deployed | No authentication/authorization; biometric data and local key handling require redesign |
| Full public end-to-end app | Not yet available | Vercel frontend is public; FastAPI API remains local |

## What has been verified

The developer shared a local `/api/health` response with:

- `status: ok`;
- `ready: true`;
- `engines_initialized: true`;
- PAD engine identified as Facenox MiniFASNetV2-SE ONNX;
- recognition model pack identified as `buffalo_l`;
- `CPUExecutionProvider` listed for PAD and recognition;
- recognition threshold status `PROVISIONAL_NOT_CALIBRATED`.

The developer also reported that image inference, webcam flow, anti-spoofing and the complete local frontend/backend workflow were tested successfully. This is local integration evidence. It is not a public deployment test, a held-out model evaluation, or a production-security review.

## Known limitations

1. The live PAD route is single-frame RGB and does not implement temporal challenge-response.
2. The default ArcFace similarity threshold of 0.45 is provisional and not calibrated on a project-specific validation protocol.
3. `IDENTIFIED_CANDIDATE` and `MATCH_CANDIDATE` are research outcomes, not authorization decisions.
4. E1–E4 demonstrate feature/token operations and compatible tensor shapes, not a validated PAD classifier.
5. E5 is a constrained pipeline-status explanation and is not a liveness model.
6. Grad-CAM requires a matching PyTorch checkpoint; parity with ONNX must be checked on identical preprocessing before making a model-decision explanation claim.
7. E11 is described as an offline RGB/depth/NIR baseline, but the supplied report does not contain a verified final checkpoint, official held-out predictions or aggregate metrics.
8. The API has no authentication or authorization layer and is not suitable for public exposure.
9. The existing Fernet key is stored beside the SQLite database by default. This is not production key management.
10. The public frontend is not connected to a publicly deployed backend.

## Recommended next steps

### Documentation and repository hygiene

- [x] Document the architecture and current deployment boundary.
- [x] Document the full local source tree and publication exclusions.
- [ ] Add this documentation to the intended root monorepo after verifying repository layout.
- [ ] Review model licenses and pin external dependencies.
- [ ] Remove local artifacts, secrets, private biometric data and generated caches from Git tracking/history if necessary.

### Reproducible backend packaging

- [ ] Build a complete Linux dependency lock from the actual working environment.
- [ ] Pin the Facenox source revision and model files.
- [ ] Record model checksums.
- [ ] Create a Docker image.
- [ ] Test model initialization and inference inside the container locally.
- [ ] Measure RAM, CPU, disk and startup requirements.

### Security before public backend deployment

- [ ] Add authentication.
- [ ] Add per-route and per-resource authorization.
- [ ] Protect identity listing, audit and explanation artifacts.
- [ ] Move vault-key handling into a separate secret/key-management system.
- [ ] Add persistent storage, backup, restore and key-recovery procedures.
- [ ] Define consent, retention, deletion and incident-response policies.
- [ ] Add rate limiting and operational safeguards.

### Scientific validation

- [ ] Prepare subject/session-disjoint train, validation and test protocols.
- [ ] Calibrate PAD and recognition thresholds on validation data.
- [ ] Freeze thresholds before test evaluation.
- [ ] Run held-out PAD metrics by attack type.
- [ ] Run 1:N identification and 1:1 verification metrics.
- [ ] Validate PyTorch/ONNX parity for Grad-CAM examples.
- [ ] Publish limitations and reproducibility details alongside any reported results.

## Resume wording guidance

Until the backend is secured and publicly deployed, describe the application as a **locally integrated React/Vite + FastAPI research prototype**, and list the Vercel URL as a frontend/interface demonstration only. Do not call it a publicly deployed live AI service. Once a real backend is securely deployed and tested end-to-end, update the status and links with that evidence.
