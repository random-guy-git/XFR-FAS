# Third-Party Models, Code & License Notes

XFR-FAS combines project-written integration code with external repositories, pretrained model packages and research components. Their licensing terms are not automatically the same.

This document records the third-party notices available in the supplied source bundle. It is not legal advice and should not be treated as a substitute for reviewing the exact upstream revision and model card used in a release.

## Components identified in the project materials

| Component | Use in XFR-FAS | Required review |
|---|---|---|
| Facenox `face-antispoof-onnx` | MiniFASNetV2-SE PAD code, preprocessing and model runtime | Retain upstream license and notices; pin the exact release/commit used |
| MiniFASNetV2 ONNX model card | PAD model artifact | The supplied `MODEL_NOTICE.md` records Apache-2.0 and a published SHA-256 for a specific ONNX artifact; verify the exact downloaded file hash and current card |
| InsightFace `buffalo_l` | Face detection/alignment and ArcFace embeddings | The supplied E8 notice identifies pretrained model-pack use as non-commercial research; obtain separate rights before commercial use or redistribution |
| SigLIP SO400M | E2 visual/text feature extraction | Review model card, code license and usage terms for the exact revision |
| Bunny MLP2x-GELU projector | E4 shape-compatible feature projection | Review checkpoint/model terms; do not imply it is a FaceShield-trained projector |
| Phi-3 Mini | E5 constrained status explanation | Review the model license and acceptable-use terms for the exact model version |
| OpenCV, ONNX Runtime, PyTorch, Transformers, FastAPI and related packages | Runtime and development dependencies | Retain applicable package notices and use pinned compatible versions |
| CASIA-SURF / WMCA or other datasets | Research and evaluation | Obtain datasets under their own terms; do not redistribute dataset images without permission |

## Upstream references

- Facenox source repository: <https://github.com/facenox/face-antispoof-onnx>
- MiniFASNetV2 ONNX model card: <https://huggingface.co/garciafido/minifasnet-v2-anti-spoofing-onnx>
- Original Silent-Face-Anti-Spoofing project: <https://github.com/minivision-ai/Silent-Face-Anti-Spoofing>
- InsightFace model zoo and model-pack terms: <https://github.com/deepinsight/insightface/blob/master/python-package/docs/model_zoo.md>
- SigLIP SO400M model card: <https://huggingface.co/google/siglip-so400m-patch14-384>
- Bunny model repository: <https://huggingface.co/BAAI/Bunny-v1_0-4B>
- Phi-3 Mini model card: <https://huggingface.co/microsoft/Phi-3-mini-4k-instruct>

## Model provenance and reproducibility

For any public release, record:

- upstream repository/model URL;
- tag, commit or model revision;
- exact artifact filename;
- SHA-256 checksum;
- model card and license at the time of use;
- whether the artifact is downloaded automatically or supplied by the operator;
- whether it is modified, quantized, converted or wrapped by project code.

A project using pretrained components should describe them as integrated or adapted components, not as models trained from scratch by the project team unless that training actually occurred and is supported by a reproducible training record.

## Project license

Do not add a blanket project license until the team has checked the rights for the project source, third-party source, model weights and data. A license attached to one source repository does not automatically grant redistribution or commercial-use rights for every pretrained model or dataset used by XFR-FAS.
