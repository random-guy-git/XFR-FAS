import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Fingerprint,
  LockKeyhole,
  ScanFace,
  ShieldCheck,
  Square,
  Upload,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";

import { api } from "./api";
import { startCamera, stopCamera, captureFrame, blobToFile } from "./camera";
import "./xfr.css";
import "./xfr-workflow.css";

const LIVE_INTERVAL_MS = 2200;

function mapIdentificationResult(data) {
  const status = data?.status || "UNKNOWN";
  const liveness = data?.liveness || data?.pad_results?.[0] || null;
  const padScore = typeof liveness?.logit_difference === "number"
    ? `Facenox raw logit difference: ${liveness.logit_difference.toFixed(3)} (not a probability).`
    : "";

  switch (status) {
    case "NO_FACE":
      return {
        kind: "waiting",
        label: "No face detected",
        explanation: data?.explanation?.summary || "No face is visible in the current frame. Move into the camera view.",
        detail: "Face detection is the first pipeline stage. PAD and ArcFace were not run.",
        status,
      };
    case "MULTIPLE_FACES":
      return {
        kind: "warning",
        label: "Multiple faces detected",
        explanation: data?.explanation?.summary || "More than one face is present. Identification is paused to avoid assigning an identity to the wrong person.",
        detail: `${data?.faces_detected ?? 0} faces detected. Keep exactly one person in frame.`,
        status,
      };
    case "SPOOF_REJECTED":
      return {
        kind: "spoof",
        label: "Presentation attack detected",
        explanation: data?.explanation?.summary || "Facenox classified the detected face as a spoof. ArcFace recognition was blocked.",
        detail: padScore,
        status,
        liveness,
      };
    case "IDENTIFIED_CANDIDATE": {
      const candidate = data?.candidate;
      return {
        kind: "recognized",
        label: candidate?.display_name || "Identity candidate found",
        explanation: "One bona-fide face passed PAD and was compared against the enrolled identity gallery.",
        detail: `Best cosine similarity: ${Number(candidate?.similarity ?? 0).toFixed(4)}. Compared ${data?.compared_identities ?? 0} enrolled templates. ${data?.threshold_status || ""}`,
        status,
        candidate,
      };
    }
    case "UNKNOWN_IDENTITY":
      return {
        kind: "unknown-person",
        label: "Unknown person",
        explanation: "The face passed the anti-spoofing gate, but no enrolled identity reached the current matching threshold.",
        detail: data?.best_candidate
          ? `Best similarity: ${Number(data.best_candidate.similarity).toFixed(4)}. Threshold: ${Number(data.match_threshold).toFixed(2)} (provisional).`
          : "No sufficiently similar enrolled template was found.",
        status,
      };
    case "NO_ENROLLED_IDENTITIES":
    case "NO_COMPATIBLE_TEMPLATES":
      return {
        kind: "waiting",
        label: "No enrolled identities available",
        explanation: data?.message || "The face passed PAD, but the identity gallery has no compatible templates.",
        detail: "Open Enroll identity to add consenting people to the local encrypted gallery.",
        status,
      };
    default:
      return {
        kind: "unknown",
        label: status,
        explanation: data?.message || "The backend returned an unrecognized pipeline status.",
        detail: padScore,
        status,
      };
  }
}

function ResultPanel({ result, title = "Live pipeline result" }) {
  const kind = result?.kind || "waiting";
  const Icon = kind === "recognized"
    ? CheckCircle2
    : kind === "spoof" || kind === "warning" || kind === "unknown-person"
      ? AlertTriangle
      : kind === "waiting"
        ? ScanFace
        : Activity;

  return (
    <section className="result-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">AUTOMATED DECISION PIPELINE</span>
          <h3>{title}</h3>
        </div>
        <Activity size={19} className="muted-icon" />
      </div>

      {result ? (
        <div className={`result-content result-${kind}`}>
          <div className="result-icon"><Icon size={23} /></div>
          <div className="result-copy">
            <h2>{result.label}</h2>
            <p>{result.explanation}</p>
            {result.detail && <span className="confidence">{result.detail}</span>}
          </div>
        </div>
      ) : (
        <div className="empty-result">
          <div className="empty-result-icon"><ScanFace size={30} /></div>
          <h4>Waiting for a camera frame</h4>
          <p>Start live identification. Detection, PAD and automatic 1:N recognition will run in sequence.</p>
        </div>
      )}
    </section>
  );
}

function PipelineStages({ result, cameraOn, explanation }) {
  const status = result?.status;
  const stages = [
    { name: "Face detection", state: status === "NO_FACE" ? "blocked" : status ? "passed" : "waiting" },
    { name: "Anti-spoofing", state: status === "SPOOF_REJECTED" ? "rejected" : ["BONA_FIDE", "IDENTIFIED_CANDIDATE", "UNKNOWN_IDENTITY", "NO_ENROLLED_IDENTITIES", "NO_COMPATIBLE_TEMPLATES"].includes(status) ? "passed" : ["NO_FACE", "MULTIPLE_FACES"].includes(status) ? "blocked" : "waiting" },
    { name: "Identity search", state: status === "IDENTIFIED_CANDIDATE" ? "passed" : status === "UNKNOWN_IDENTITY" ? "unknown" : ["SPOOF_REJECTED", "NO_FACE", "MULTIPLE_FACES"].includes(status) ? "blocked" : "waiting" },
    { name: "Spoof explanation", state: explanation?.status === "EXPLANATION_GENERATED" ? "passed" : status === "SPOOF_REJECTED" ? "running" : "waiting" },
  ];

  return (
    <section className="content-card">
      <div className="section-heading">
        <div>
          <span className="eyebrow">SEQUENTIAL WORKFLOW</span>
          <h3>Pipeline stages</h3>
        </div>
        <span className={`camera-indicator ${cameraOn ? "online" : ""}`}>
          <span />{cameraOn ? "SCANNING" : "STOPPED"}
        </span>
      </div>
      <div className="pipeline-stage-list">
        {stages.map((stage, index) => (
          <div className="pipeline-stage" key={stage.name}>
            <div className={`pipeline-stage-marker stage-${stage.state}`}>
              {stage.state === "passed" ? <CheckCircle2 size={16} /> : stage.state === "rejected" ? <X size={16} /> : <span>{index + 1}</span>}
            </div>
            <div className="pipeline-stage-copy">
              <strong>{stage.name}</strong>
              <span>{stage.state === "passed" ? "Completed" : stage.state === "rejected" ? "Spoof detected" : stage.state === "blocked" ? "Not executed" : stage.state === "unknown" ? "No identity match" : stage.state === "running" ? "Generating Grad-CAM" : "Waiting"}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="pipeline-note">ArcFace is only invoked after exactly one face passes the PAD gate. A spoof, no-face or multiple-face frame stops before identity search.</p>
    </section>
  );
}

function CameraPanel({ videoRef, active, onStart, onStop, busy }) {
  return (
    <section className="camera-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">CAMERA INPUT</span>
          <h3>Live identification feed</h3>
        </div>
        <span className={`camera-indicator ${active ? "online" : ""}`}>
          <span />{active ? "LIVE" : "OFF"}
        </span>
      </div>
      <div className="camera-preview">
        <video ref={videoRef} autoPlay playsInline muted className={active ? "video-active" : "video-inactive"} />
        {!active && (
          <div className="camera-placeholder">
            <div className="camera-placeholder-icon"><Camera size={30} /></div>
            <p>Camera is not active</p>
            <span>Start the camera to run the complete identification pipeline.</span>
          </div>
        )}
        {active && <div className="camera-live-label"><span />Live frames are being analyzed</div>}
      </div>
      <div className="camera-actions">
        {!active ? (
          <button type="button" className="button button-primary" onClick={onStart} disabled={busy}>
            <Camera size={17} /> Start live identification
          </button>
        ) : (
          <button type="button" className="button button-secondary" onClick={onStop}>
            <Square size={15} /> Stop scanning
          </button>
        )}
      </div>
    </section>
  );
}

function SpoofExplanation({ explanation, busy }) {
  if (!explanation && !busy) return null;

  return (
    <section className="content-card spoof-explanation">
      <div className="section-heading">
        <div>
          <span className="eyebrow">EXPLAINABLE AI / E9</span>
          <h3>Why was this frame classified as spoof?</h3>
        </div>
        <Activity size={19} className="muted-icon" />
      </div>
      {busy && <p>Generating a class-specific Grad-CAM explanation with the E9 PyTorch checkpoint...</p>}
      {explanation?.error && <div className="inline-message">Grad-CAM could not be generated: {explanation.error}</div>}
      {explanation?.status === "EXPLANATION_GENERATED" && (
        <>
          <p>{explanation.summary}</p>
          {explanation.overlay_url && (
            <img
              className="explanation-overlay"
              src={api.resolveUrl(explanation.overlay_url)}
              alt="Grad-CAM overlay highlighting image regions associated with the spoof class"
            />
          )}
          <div className="explanation-meta">
            <strong>{explanation.method || "Grad-CAM"}</strong>
            <span>Explained class: {explanation.explained_label || "SPOOF"}</span>
            <span>PyTorch/ONNX parity: {explanation.parity_verified ? "verified for this frame" : "not verified"}</span>
          </div>
          {explanation.warning && <p className="pipeline-warning">{explanation.warning}</p>}
          {explanation.interpretation_limit && <p className="pipeline-note">{explanation.interpretation_limit}</p>}
        </>
      )}
    </section>
  );
}

export default function XfrApp() {
  const [page, setPage] = useState("identify");
  const [backend, setBackend] = useState("checking");
  const [identityCount, setIdentityCount] = useState(0);

  // Live identification state: one video stream runs detection -> PAD -> 1:N search.
  const [liveCameraOn, setLiveCameraOn] = useState(false);
  const [liveBusy, setLiveBusy] = useState(false);
  const [liveResult, setLiveResult] = useState(null);
  const [spoofExplanation, setSpoofExplanation] = useState(null);
  const [explanationBusy, setExplanationBusy] = useState(false);

  // Enrollment state. The backend generates identity_id; the user supplies only a display name.
  const [personName, setPersonName] = useState("");
  const [enrollmentSamples, setEnrollmentSamples] = useState([]);
  const [enrollCameraOn, setEnrollCameraOn] = useState(false);
  const [enrollBusy, setEnrollBusy] = useState(false);
  const [enrollMessage, setEnrollMessage] = useState("");
  const [enrolledIdentity, setEnrolledIdentity] = useState(null);

  const liveVideo = useRef(null);
  const liveStream = useRef(null);
  const liveTimer = useRef(null);
  const liveFrameBusy = useRef(false);
  const lastFrameWasSpoof = useRef(false);
  const spoofIncidentId = useRef(0);

  const enrollVideo = useRef(null);
  const enrollStream = useRef(null);
  const enrollmentPreviewUrls = useRef(new Set());

  const refreshIdentityCount = useCallback(async () => {
    try {
      const data = await api.listIdentities();
      setIdentityCount(Number(data?.count ?? data?.identities?.length ?? 0));
    } catch {
      // The health indicator already reports API connectivity. Keep the last count on transient errors.
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    api.health()
      .then(async () => {
        if (mounted) setBackend("online");
        await refreshIdentityCount();
      })
      .catch(() => {
        if (mounted) setBackend("offline");
      });
    return () => { mounted = false; };
  }, [refreshIdentityCount]);

  function stopLiveCamera() {
    if (liveTimer.current) {
      clearInterval(liveTimer.current);
      liveTimer.current = null;
    }
    stopCamera(liveStream.current, liveVideo.current);
    liveStream.current = null;
    liveFrameBusy.current = false;
    lastFrameWasSpoof.current = false;
    spoofIncidentId.current += 1;
    setLiveCameraOn(false);
  }

  function stopEnrollCamera() {
    stopCamera(enrollStream.current, enrollVideo.current);
    enrollStream.current = null;
    setEnrollCameraOn(false);
  }

  function stopAllCameras() {
    if (liveTimer.current) {
      clearInterval(liveTimer.current);
      liveTimer.current = null;
    }
    stopCamera(liveStream.current, liveVideo.current);
    stopCamera(enrollStream.current, enrollVideo.current);
    liveStream.current = null;
    enrollStream.current = null;
    setLiveCameraOn(false);
    setEnrollCameraOn(false);
    liveFrameBusy.current = false;
  }

  useEffect(() => () => {
    if (liveTimer.current) clearInterval(liveTimer.current);
    stopCamera(liveStream.current, liveVideo.current);
    stopCamera(enrollStream.current, enrollVideo.current);
    enrollmentPreviewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    enrollmentPreviewUrls.current.clear();
  }, []);

  async function runSpoofExplanation(file, incident) {
    setExplanationBusy(true);
    setSpoofExplanation(null);
    try {
      const result = await api.explainSpoof(file);
      if (spoofIncidentId.current === incident && lastFrameWasSpoof.current) {
        setSpoofExplanation(result);
      }
    } catch (error) {
      if (spoofIncidentId.current === incident && lastFrameWasSpoof.current) {
        setSpoofExplanation({ error: error.message });
      }
    } finally {
      if (spoofIncidentId.current === incident) setExplanationBusy(false);
    }
  }

  async function analyzeLiveFrame() {
    if (liveFrameBusy.current || !liveVideo.current) return;
    liveFrameBusy.current = true;
    setLiveBusy(true);

    try {
      const blob = await captureFrame(liveVideo.current);
      const file = blobToFile(blob, `live-frame-${Date.now()}.jpg`);
      const data = await api.identifyFace(file);
      const mapped = mapIdentificationResult(data);
      setLiveResult(mapped);

      if (data?.status === "SPOOF_REJECTED") {
        if (!lastFrameWasSpoof.current) {
          lastFrameWasSpoof.current = true;
          const incident = ++spoofIncidentId.current;
          runSpoofExplanation(file, incident);
        }
      } else {
        lastFrameWasSpoof.current = false;
        spoofIncidentId.current += 1;
        setSpoofExplanation(null);
        setExplanationBusy(false);
      }
    } catch (error) {
      setLiveResult({
        status: "REQUEST_ERROR",
        kind: "error",
        label: "Frame analysis failed",
        explanation: error.message,
        detail: "The camera remains active and will retry on the next interval.",
      });
      lastFrameWasSpoof.current = false;
      spoofIncidentId.current += 1;
    } finally {
      liveFrameBusy.current = false;
      setLiveBusy(false);
    }
  }

  async function startLiveCamera() {
    try {
      stopAllCameras();
      setLiveResult(null);
      setSpoofExplanation(null);
      const stream = await startCamera(liveVideo.current);
      liveStream.current = stream;
      setLiveCameraOn(true);
      // Requests are sequential. If one frame takes longer than the interval, it is not overlapped.
      await analyzeLiveFrame();
      liveTimer.current = setInterval(analyzeLiveFrame, LIVE_INTERVAL_MS);
    } catch (error) {
      setLiveResult({
        status: "CAMERA_ERROR",
        kind: "error",
        label: "Camera unavailable",
        explanation: error.message,
      });
    }
  }

  function createEnrollmentSample(file, source) {
    const previewUrl = URL.createObjectURL(file);
    enrollmentPreviewUrls.current.add(previewUrl);
    return { file, previewUrl, source };
  }

  function removeEnrollmentSample(index) {
    const sample = enrollmentSamples[index];
    if (!sample) return;
    URL.revokeObjectURL(sample.previewUrl);
    enrollmentPreviewUrls.current.delete(sample.previewUrl);
    setEnrollmentSamples((previous) => previous.filter((_, i) => i !== index));
    setEnrollMessage("Sample removed. Capture or upload a replacement.");
  }

  function clearEnrollmentSamples() {
    enrollmentSamples.forEach((sample) => {
      URL.revokeObjectURL(sample.previewUrl);
      enrollmentPreviewUrls.current.delete(sample.previewUrl);
    });
    setEnrollmentSamples([]);
  }

  function addEnrollmentFiles(fileList) {
    const selected = Array.from(fileList || []);
    if (!selected.length) return;
    if (selected.some((file) => !file.type.startsWith("image/"))) {
      setEnrollMessage("Only image files are accepted.");
      return;
    }
    const remaining = 5 - enrollmentSamples.length;
    if (selected.length > remaining) {
      setEnrollMessage(`You can add only ${remaining} more image(s). Enrollment requires five samples.`);
      return;
    }
    const additions = selected.map((file) => createEnrollmentSample(file, "upload"));
    setEnrollmentSamples((previous) => [...previous, ...additions]);
    setEnrollMessage(`${enrollmentSamples.length + additions.length}/5 samples collected.`);
  }

  async function startEnrollCamera() {
    if (enrollmentSamples.length >= 5) {
      setEnrollMessage("Five samples are already collected. Remove one to replace it.");
      return;
    }
    try {
      stopAllCameras();
      const stream = await startCamera(enrollVideo.current);
      enrollStream.current = stream;
      setEnrollCameraOn(true);
      setEnrollMessage("Camera ready. Capture five separate views of the consenting person.");
    } catch (error) {
      setEnrollMessage(error.message);
    }
  }

  async function captureEnrollmentSample() {
    if (enrollmentSamples.length >= 5) return;
    try {
      const blob = await captureFrame(enrollVideo.current);
      const file = blobToFile(blob, `enrollment-sample-${enrollmentSamples.length + 1}.jpg`);
      const sample = createEnrollmentSample(file, "camera");
      const nextCount = enrollmentSamples.length + 1;
      setEnrollmentSamples((previous) => [...previous, sample]);
      setEnrollMessage(`${nextCount}/5 samples collected.`);
      if (nextCount === 5) {
        stopEnrollCamera();
        setEnrollMessage("Five samples collected. Submit enrollment to run PAD on every sample.");
      }
    } catch (error) {
      setEnrollMessage(error.message);
    }
  }

  async function enrollIdentity() {
    if (!personName.trim()) {
      setEnrollMessage("Enter the person's display name.");
      return;
    }
    if (enrollmentSamples.length !== 5) {
      setEnrollMessage(`Five separate samples are required. You currently have ${enrollmentSamples.length}/5.`);
      return;
    }

    setEnrollBusy(true);
    setEnrollMessage("Checking all five samples through Facenox, then creating the encrypted identity template...");
    setEnrolledIdentity(null);
    try {
      const result = await api.enrollIdentity({
        files: enrollmentSamples.map((sample) => sample.file),
        displayName: personName.trim(),
      });
      setEnrolledIdentity(result?.identity || null);
      setEnrollMessage(`Enrollment successful. System-generated identity ID: ${result?.identity?.identity_id || "created"}.`);
      clearEnrollmentSamples();
      setPersonName("");
      await refreshIdentityCount();
    } catch (error) {
      setEnrollMessage(error.message || "Enrollment failed. The five samples were not enrolled.");
    } finally {
      setEnrollBusy(false);
    }
  }

  function navigate(nextPage) {
    stopAllCameras();
    setPage(nextPage);
    if (nextPage === "identify") {
      setSpoofExplanation(null);
      lastFrameWasSpoof.current = false;
    }
  }

  return (
    <div className="xfr-app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><ShieldCheck size={23} /></div>
          <div><h1>XFR<span>-</span>FAS</h1><p>Explainable identity intelligence</p></div>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <button className={`nav-item ${page === "identify" ? "nav-active" : ""}`} onClick={() => navigate("identify")}>
          <ScanFace size={19} /><span>Live identification</span>
          {page === "identify" && <span className="nav-indicator" />}
        </button>
        <button className={`nav-item ${page === "enroll" ? "nav-active" : ""}`} onClick={() => navigate("enroll")}>
          <Users size={19} /><span>Enroll identity</span>
          {page === "enroll" && <span className="nav-indicator" />}
        </button>

        <div className="sidebar-bottom">
          <div className="privacy-note">
            <LockKeyhole size={17} />
            <div><strong>Privacy first</strong><p>Face templates are encrypted in the local identity vault.</p></div>
          </div>
          <div className="sidebar-version">XFR-FAS <span>•</span> Research prototype</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span><ArrowRight size={14} />
            <strong>{page === "identify" ? "Live identification" : "Enroll identity"}</strong>
          </div>
          <div className={`connection-status ${backend}`}>
            {backend === "online" ? <Wifi size={15} /> : <WifiOff size={15} />}
            <span>{backend === "checking" ? "Checking backend" : backend === "online" ? "Backend connected" : "Backend offline"}</span>
          </div>
        </header>

        {page === "identify" ? (
          <div className="page-content">
            <div className="page-heading">
              <div>
                <span className="eyebrow">AUTOMATED PIPELINE / 01</span>
                <h2>Live person identification</h2>
                <p>One camera feed. The system detects a face, checks for spoofing, then searches the enrolled gallery automatically.</p>
              </div>
              <div className="heading-symbol"><Fingerprint size={29} /></div>
            </div>

            <div className="security-grid">
              <div className="left-column">
                <CameraPanel
                  videoRef={liveVideo}
                  active={liveCameraOn}
                  onStart={startLiveCamera}
                  onStop={stopLiveCamera}
                  busy={liveBusy}
                />
                <ResultPanel result={liveResult} />
                {liveResult?.status === "SPOOF_REJECTED" && (
                  <SpoofExplanation explanation={spoofExplanation} busy={explanationBusy} />
                )}
              </div>

              <div className="right-column">
                <PipelineStages result={liveResult} cameraOn={liveCameraOn} explanation={spoofExplanation} />

                <section className="content-card">
                  <div className="section-heading">
                    <div><span className="eyebrow">IDENTITY GALLERY</span><h3>Enrolled people</h3></div>
                    <Users size={20} className="muted-icon" />
                  </div>
                  <div className="identity-count">{identityCount}</div>
                  <p className="pipeline-note">The backend compares each bona-fide face against all compatible encrypted templates. No claimed person ID is required.</p>
                  <button type="button" className="button button-secondary full-button" onClick={() => navigate("enroll")}>
                    <Users size={17} /> Enroll a consenting person
                  </button>
                </section>

                <div className="info-card">
                  <div className="info-icon"><Activity size={19} /></div>
                  <div>
                    <strong>Frame-by-frame analysis</strong>
                    <p>Frames are analyzed sequentially. This uses single-frame PAD and does not by itself establish temporal anti-replay or camera-injection resistance.</p>
                  </div>
                </div>
                <div className="info-card">
                  <div className="info-icon"><LockKeyhole size={19} /></div>
                  <div>
                    <strong>Research threshold</strong>
                    <p>The current ArcFace threshold of 0.45 is provisional and uncalibrated. An identified candidate is not an authorization decision.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="page-content">
            <div className="page-heading">
              <div>
                <span className="eyebrow">IDENTITY GALLERY / 02</span>
                <h2>Enroll a person</h2>
                <p>Register a consenting person once. The system generates the internal identity ID automatically.</p>
              </div>
              <div className="heading-symbol"><Users size={29} /></div>
            </div>

            <div className="recognition-grid">
              <section className="content-card">
                <div className="section-heading">
                  <div><span className="eyebrow">NEW IDENTITY</span><h3>Person details</h3></div>
                  <Fingerprint size={20} className="muted-icon" />
                </div>

                <div className="form-field">
                  <label htmlFor="person-name">Person's display name</label>
                  <input
                    id="person-name"
                    value={personName}
                    onChange={(event) => setPersonName(event.target.value)}
                    placeholder="Enter the person's name"
                    disabled={enrollBusy}
                  />
                </div>
                <p className="pipeline-note">No person ID is needed. FastAPI creates a unique internal ID and returns it after successful enrollment.</p>

                <div className="enrollment-photo">
                  <div className="section-heading small-heading">
                    <div><h4>Five enrollment samples</h4><p>Capture five separate views or upload five different images.</p></div>
                  </div>

                  <div className="sample-counter">
                    <strong>Samples collected: {enrollmentSamples.length}/5</strong>
                    <span>{enrollmentSamples.length === 5 ? "Ready to submit" : `${5 - enrollmentSamples.length} remaining`}</span>
                  </div>

                  {enrollmentSamples.length > 0 && (
                    <div className="sample-grid">
                      {enrollmentSamples.map((sample, index) => (
                        <div className="sample-thumb" key={`${sample.previewUrl}-${index}`}>
                          <img src={sample.previewUrl} alt={`Enrollment sample ${index + 1}`} />
                          <span>Sample {index + 1}</span>
                          <button type="button" className="remove-photo" onClick={() => removeEnrollmentSample(index)} disabled={enrollBusy} aria-label={`Remove sample ${index + 1}`}>
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {enrollmentSamples.length < 5 && (
                    <label className="upload-zone compact-upload">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/bmp"
                        multiple
                        onChange={(event) => {
                          addEnrollmentFiles(event.target.files);
                          event.target.value = "";
                        }}
                        disabled={enrollBusy}
                      />
                      <div className="upload-icon"><Upload size={21} /></div>
                      <strong>Upload enrollment images</strong>
                      <span>Select up to {5 - enrollmentSamples.length} more</span>
                    </label>
                  )}

                  <div className="or-divider"><span>OR CAPTURE WITH CAMERA</span></div>
                  <video ref={enrollVideo} autoPlay playsInline muted className={`enroll-video ${enrollCameraOn ? "video-active" : "video-inactive"}`} />

                  {enrollCameraOn && (
                    <div className="camera-actions">
                      <button type="button" className="button button-primary" onClick={captureEnrollmentSample} disabled={enrollBusy || enrollmentSamples.length >= 5}>
                        <Camera size={16} /> Capture sample {Math.min(enrollmentSamples.length + 1, 5)}/5
                      </button>
                      <button type="button" className="button button-secondary" onClick={stopEnrollCamera} disabled={enrollBusy}>
                        <Square size={15} /> Stop camera
                      </button>
                    </div>
                  )}

                  {!enrollCameraOn && enrollmentSamples.length < 5 && (
                    <button type="button" className="button button-secondary full-button" onClick={startEnrollCamera} disabled={enrollBusy}>
                      <Camera size={17} /> Open enrollment camera
                    </button>
                  )}

                  {enrollmentSamples.length > 0 && (
                    <button type="button" className="button button-secondary full-button" onClick={clearEnrollmentSamples} disabled={enrollBusy} style={{ marginTop: "10px" }}>
                      <X size={16} /> Clear all samples
                    </button>
                  )}
                </div>

                {enrollMessage && <div className="inline-message" role="status" aria-live="polite">{enrollMessage}</div>}

                {enrolledIdentity?.identity_id && (
                  <div className="inline-message" role="status">
                    System-generated ID: <strong>{enrolledIdentity.identity_id}</strong>
                  </div>
                )}

                <button
                  type="button"
                  className="button button-primary full-button enroll-submit"
                  onClick={enrollIdentity}
                  disabled={enrollBusy || enrollmentSamples.length !== 5 || !personName.trim()}
                >
                  <Fingerprint size={17} /> {enrollBusy ? "Validating and enrolling..." : "Enroll person (5 samples)"}
                </button>

                <div className="privacy-footnote">
                  <LockKeyhole size={15} /> The backend checks every sample through PAD. Only encrypted aggregated face embeddings are stored in the E8 vault; uploaded raw images are not stored by the enrollment API.
                </div>
              </section>

              <div className="right-column">
                <section className="content-card">
                  <div className="section-heading"><div><span className="eyebrow">CURRENT GALLERY</span><h3>Registered identities</h3></div><Users size={20} className="muted-icon" /></div>
                  <div className="identity-count">{identityCount}</div>
                  <p className="pipeline-note">These templates are used for automatic 1:N identification. During scanning, the person does not need to claim or enter an ID.</p>
                  <button type="button" className="button button-secondary full-button" onClick={refreshIdentityCount}>Refresh gallery count</button>
                </section>
                <div className="info-card">
                  <div className="info-icon"><ShieldCheck size={19} /></div>
                  <div><strong>Enrollment gate</strong><p>All five images must each contain exactly one bona-fide face. If any sample is spoofed, empty or contains multiple faces, the backend rejects the enrollment request without saving a template.</p></div>
                </div>
              </div>
            </div>
          </div>
        )}

        <footer className="app-footer">
          <span>XFR-FAS · Explainable Face Recognition & Face Anti-Spoofing</span>
          <span>Research prototype · Not an access-control system</span>
        </footer>
      </main>
    </div>
  );
}
