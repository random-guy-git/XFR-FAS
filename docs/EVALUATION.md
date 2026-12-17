# Evaluation Protocol & Metrics

The project includes an evaluation workspace intended to separate PAD performance, identity-search performance and runtime latency. The existence of scripts and result files does not by itself establish that a valid held-out experiment has been completed.

## 1. Evaluation workspace

```text
 evaluation/
 ├── dataset/
 │   ├── bona_fide/
 │   ├── enrolled_probes/
 │   ├── print_attacks/
 │   ├── screen_replay/
 │   └── unknown_probes/
 ├── manifests/
 │   ├── pad_test.csv
 │   └── recognition_test.csv
 ├── predictions/
 │   ├── pad_predictions.csv
 │   └── recognition_predictions.csv
 ├── results/
 │   ├── latency_metrics.json
 │   ├── pad_metrics.json
 │   └── recognition_metrics.json
 └── scripts/
     ├── build_manifests.py
     ├── collect_pad_predictions.py
     ├── collect_recognition_predictions.py
     ├── evaluate_latency.py
     ├── evaluate_pad.py
     └── evaluate_recognition.py
```

The dataset directories are placeholders/conventions. Dataset images must be obtained under the relevant dataset terms and should not be committed to the public repository.

## 2. PAD evaluation

Use a labelled, held-out test set with bona fide samples and attack samples. Keep subject/session identities separated between training, validation and test splits. Do not randomly split adjacent frames from the same capture across train and test.

The primary metrics described in the project report are:

- **APCER:** proportion of attack presentations incorrectly classified as bona fide. Report by attack type where possible.
- **BPCER:** proportion of bona fide presentations incorrectly classified as attacks.
- **ACER:** average of APCER and BPCER under the stated protocol.
- **ROC-AUC / EER:** threshold-independent ranking summary and equal-error operating point, reported with their protocol and score definition.

Freeze the decision threshold using validation data before calculating held-out test metrics. Do not tune on the test set.

## 3. Recognition evaluation

For 1:N identification, report at least:

- Rank-1 identification rate;
- FNIR (false-negative identification rate) for mated searches;
- FPIR (false-positive identification rate) for non-mated searches;
- TPIR where applicable under the same protocol;
- gallery size, number of known and unknown probes, identity counts, model pack and threshold source.

For a separate 1:1 verification experiment, report TAR at explicitly stated FAR operating points. Distinguish matching scores from calibrated probabilities.

## 4. Latency and system measurements

Report the hardware, provider, batch size, image dimensions, warm-up policy, number of repetitions, percentile definitions and whether the measurement includes image decoding, model startup, PAD, recognition, API overhead or the complete request path.

The project report includes one recorded E1–E4 feature-pipeline case with a total of approximately 44.61 seconds. That is a single recorded feature-pipeline observation, not an end-to-end application latency benchmark and not a general performance guarantee.

The local integrated health response shared during development reported `CPUExecutionProvider` for PAD and recognition. Record the provider returned by the actual process used for each benchmark rather than inferring GPU execution from the machine's GPU hardware.

## 5. What has and has not been established

The project report records 22 backend tests using mocked PAD, recognition and vault components. They cover API/control-flow behavior such as readiness, invalid uploads, no-face and multiple-face handling, spoof rejection before recognition, enrollment validation, duplicate IDs, unknown identities and the non-authorization status of candidate results.

Those mocked tests are useful software evidence, but they do not measure biometric accuracy.

The supplied report does not provide a complete held-out PAD prediction set, calibrated PAD operating threshold, final APCER/BPCER/ACER values, a calibrated ArcFace threshold, or final recognition Rank-1/FPIR/FNIR results. Therefore this documentation deliberately does not claim a final PAD or recognition accuracy figure.

The default PAD threshold of `0.5` and default ArcFace cosine threshold of `0.45` are configuration defaults. The recognition threshold is explicitly labelled `PROVISIONAL_NOT_CALIBRATED` in the application.

## 6. Reproducibility checklist

Before publishing quantitative results, archive:

- dataset and protocol name/version;
- data license and access conditions;
- anonymized subject/session split manifest;
- model name, source, checkpoint hash and runtime provider;
- preprocessing configuration;
- validation procedure and frozen threshold;
- raw predictions and ground-truth labels;
- metric script version and output;
- hardware and runtime measurement methodology;
- limitations, exclusions and failed cases.

Never publish face images, real identity mappings or private audit records as evidence. Use consented data and anonymized IDs, and publish aggregates or approved visual examples only.
