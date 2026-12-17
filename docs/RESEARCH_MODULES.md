# Research Modules: E1–E11

XFR-FAS is a collection of related implementation and research stages. The stages do not all serve the same purpose, and their outputs should not be treated as interchangeable.

## E1 — Spoof-Aware Visual Perception (SAVP)

**Purpose:** Create an auxiliary three-channel representation that exposes texture, luminance and gradient-structure cues alongside the original RGB image.

**Implementation:**

- Convert RGB to grayscale using the documented weighted luminance equation.
- Compute a Local Binary Pattern (LBP) map.
- Compute a dense HOG-derived spatial response.
- Stack the channels in `[LBP, Gray, HOG]` order.

The supplied implementation records its LBP/HOG parameter choices as reproducible engineering defaults. They should not be described as exact official FaceShield hyperparameters unless independently verified against the relevant publication/source.

**Output:** SAVP image, component maps, preview and metadata. E1 is a representation stage, not a standalone PAD classifier.

## E2 — SigLIP visual and text feature extraction

**Purpose:** Extract patch-level visual representations for paired RGB and SAVP inputs and compare visual tokens against a task prompt.

**Implementation:** Uses the pretrained `google/siglip-so400m-patch14-384` vision tower. The project report records a 384 × 384 input and 729 tokens of 1,152 features per stream in the documented configuration.

**Output:** RGB/SAVP token tensors, text features, cosine similarities and feature metadata.

**Boundary:** The project implementation adapts public Hugging Face model components; it does not claim tensor-level equivalence to every custom upstream FaceShield implementation.

## E3 — Prompt-Guided Visual Token Masking (PVTM)

**Purpose:** Select prompt-related visual tokens and apply controlled token-level masking.

**Implementation:** Normalize visual and text features, calculate token/text cosine similarities, identify candidate tokens using a global percentile rule, and zero a configured subset while retaining tensor dimensions. The documented settings include a 90th-percentile selection rule, a 5% drop ratio and a fixed seed of 42.

**Output:** Similarity arrays, candidate/final masks, masked token tensors, token-grid previews and metadata.

**Boundary:** PVTM operates on visual tokens. It is not pixel-level segmentation, a spoof mask or a trained PAD classifier.

## E4 — Multimodal projector compatibility

**Purpose:** Map SigLIP token width to a downstream hidden width using an MLP2x-GELU projector.

**Implementation:** The report describes a public Bunny projector mapping 1,152-dimensional token vectors through a 3,072-dimensional hidden/output representation.

**Boundary:** The public projector is shape-compatible. It is not the unavailable FaceShield-finetuned projector and was not trained on this project's PVTM-masked PAD distribution. Successful tensor projection demonstrates dimensional compatibility, not validated biometric reasoning.

## E5 — Constrained pipeline-status explanation

**Purpose:** Produce a cautious textual summary of numerical pipeline metadata.

**Implementation:** Summarizes tensor dimensions, finite-value checks and numerical statistics, then passes those summaries as text to a Phi-3 model. The documented output validation constrains the status to `NOT_DETERMINED` and filters unsupported live/spoof assertions.

**Boundary:** E5 is not a PAD classifier, a face-recognition model or a source of verified liveness decisions. The documented implementation passes numerical summaries as text; it does not inject the projected visual embeddings into Phi-3 as a multimodal model input.

## E6 — Face detection and five-point alignment

**Purpose:** Locate faces, preserve bounding boxes and landmarks, create expanded crops and normalize face geometry.

**Implementation:** The supplied executable baseline uses OpenCV YuNet and five-point partial-affine alignment. The broader project also discusses SCRFD-based detection through InsightFace `buffalo_l` in the recognition path. These are separate detector roles and should not be conflated.

**Output:** Face boxes, landmarks, confidence values, expanded crops and aligned face images.

## E7 — RGB presentation-attack detection

**Purpose:** Classify a single RGB face input as bona fide or spoof before recognition is considered.

**Implementation:** The integrated application uses Facenox MiniFASNetV2-SE through ONNX Runtime, with the external Facenox source/model assets expected at the configured locations.

**Output:** Per-face detection and PAD results, raw logits/score fields, decision threshold and timing information.

**Boundary:** The live route is single-frame RGB. A successful single-frame decision does not prove resilience to every print, replay, mask, deepfake, virtual-camera or injection attack. The returned logits are not calibrated probabilities.

## E8 — Liveness-gated ArcFace enrollment and identification

**Purpose:** Extract and compare identity embeddings only after PAD accepts exactly one bona fide face.

**Implementation:** Uses InsightFace `buffalo_l` / ArcFace embeddings. Enrollment accepts five samples, validates each through PAD, extracts and normalizes embeddings, averages the five vectors and stores the normalized aggregate template in an encrypted SQLite vault.

**Identification:** Extracts one probe embedding, compares it with compatible enrolled templates using cosine similarity and returns a candidate or unknown result.

**Boundary:** The default similarity threshold of 0.45 is provisional and uncalibrated. The API explicitly marks candidate results as non-authorization outcomes. The five-sample API validates five uploaded files but cannot prove they originated from five independent capture events.

## E9 — Grad-CAM diagnostic

**Purpose:** Generate a class-specific visualization for the SPOOF class of the Facenox PyTorch checkpoint.

**Implementation:** Uses Grad-CAM on a PyTorch checkpoint and can compare PyTorch/ONNX logits on the same preprocessed input.

**Output:** Heatmap, overlay and metadata describing the model, selected layer, class and parity information.

**Boundary:** The ONNX model is used for the deployed PAD decision; the PyTorch checkpoint provides gradients for Grad-CAM. Only describe the heatmap as explaining the deployed ONNX decision when parity has been verified for the same input. Grad-CAM is neither causal proof nor pixel-level segmentation.

## E10 — Application integration

**Purpose:** Provide a usable application around the model pipeline.

**Implementation:** React/Vite frontend, browser camera/image workflows, FastAPI routes and backend orchestration. The UI supports image/camera input, enrollment, 1:N identification, result presentation and access to identity/audit information in the local research setup.

**Boundary:** The public frontend is currently hosted separately. The backend remains local and is not publicly connected. The existence of a deployed frontend does not mean that cloud inference is deployed.

## E11 — RGB/depth/NIR multimodal research branch

The project report describes a separate offline research package for synchronized RGB, depth and near-infrared inputs, using modality-specific encoders and modality attention. It describes ablation modes for RGB, RGB+Depth, RGB+NIR and RGB+Depth+NIR, with a CASIA-SURF-oriented data protocol.

**Boundary:** This branch is separate from the live Facenox RGB route. The report does not provide a verified final checkpoint, official test predictions or aggregate E11 metrics. It should not be presented as an active part of the deployed application. The supplied directory-tree snapshot did not show a top-level `faceshield_e11/` directory; confirm the path and code are present before publishing that module as repository content.

## How to interpret the stages

| Stage | Main artifact | Is it the live PAD decision model? |
|---|---|---|
| E1 | SAVP image | No |
| E2 | SigLIP visual/text tokens | No |
| E3 | PVTM token masks | No |
| E4 | Projected token tensors | No |
| E5 | Constrained pipeline-status text | No |
| E6 | Face boxes and aligned crops | No, detection/alignment utility |
| E7 | Facenox PAD result | **Yes, for the integrated single-frame RGB path** |
| E8 | ArcFace embedding / candidate | Recognition only, after PAD gate |
| E9 | Grad-CAM diagnostic | Explanation utility, not a classifier |
| E10 | Integrated application | Orchestration and UI |
| E11 | RGB/depth/NIR research model | Separate offline research path |

The E12 evaluation framework is described separately in [Evaluation](EVALUATION.md).
