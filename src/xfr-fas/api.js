const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, options);
  } catch {
    throw new Error(
      "Cannot connect to the XFR-FAS backend. Start the Python API and check VITE_API_BASE_URL."
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json().catch(() => ({}))
    : await response.text().catch(() => "");

  if (!response.ok) {
    const detail =
      typeof payload === "string"
        ? payload
        : payload?.detail ?? payload?.message ?? payload?.error;
    const message =
      typeof detail === "string"
        ? detail
        : detail?.message || JSON.stringify(detail || {});
    throw new Error(message || `Backend request failed (${response.status}).`);
  }

  return payload;
}

function singleFileForm(file, extra = {}) {
  if (!(file instanceof Blob)) {
    throw new Error("A valid image File or Blob is required.");
  }

  const form = new FormData();
  form.append("file", file, file.name || "camera-frame.jpg");
  Object.entries(extra).forEach(([key, value]) => {
    if (value !== undefined && value !== null) form.append(key, String(value));
  });
  return form;
}

export const api = {
  health: () => request("/api/health"),

  listIdentities: () => request("/api/identities"),

  // Diagnostic single-image PAD. The main live workflow uses identifyFace instead.
  analyzeImage: (file, threshold = 0.5) =>
    request("/api/antispoof/image", {
      method: "POST",
      body: singleFileForm(file, { threshold }),
    }),

  analyzeFrame: (blob, threshold = 0.5) =>
    request("/api/antispoof/frame", {
      method: "POST",
      body: singleFileForm(blob, { threshold }),
    }),

  // Enrollment assigns the internal identity ID on the backend.
  // The UI supplies only a display name and five independent image captures.
  enrollIdentity: ({ files, displayName, padThreshold = 0.5 }) => {
    if (!Array.isArray(files) || files.length !== 5) {
      throw new Error("Exactly five enrollment images are required.");
    }
    if (!displayName?.trim()) {
      throw new Error("Enter the person's name before enrolling.");
    }

    const form = new FormData();
    form.append("display_name", displayName.trim());
    form.append("pad_threshold", String(padThreshold));

    files.forEach((file, index) => {
      if (!(file instanceof Blob)) {
        throw new Error(`Enrollment sample ${index + 1} is not a valid image.`);
      }
      form.append("files", file, file.name || `enrollment-sample-${index + 1}.jpg`);
    });

    return request("/api/identity/enroll", {
      method: "POST",
      body: form,
    });
  },

  // Automatic 1:N identification: no claimed identity ID is supplied.
  identifyFace: (file, { padThreshold = 0.5, matchThreshold = 0.45, topK = 3 } = {}) =>
    request("/api/identity/identify", {
      method: "POST",
      body: singleFileForm(file, {
        pad_threshold: padThreshold,
        match_threshold: matchThreshold,
        top_k: topK,
      }),
    }),

  // Called only after the identify endpoint reports exactly one SPOOF face.
  explainSpoof: (file) =>
    request("/api/explain/spoof", {
      method: "POST",
      body: singleFileForm(file),
    }),

  // Retained for compatibility with older 1:1 UI flows. The new live workflow
  // must use identifyFace() and does not ask a user to enter an identity ID.
  recognizeIdentity: ({ file, identityId, padThreshold = 0.5, matchThreshold = 0.45 }) => {
    if (!identityId?.trim()) throw new Error("A claimed identity ID is required for 1:1 verification.");
    return request("/api/identity/recognize", {
      method: "POST",
      body: singleFileForm(file, {
        identity_id: identityId.trim(),
        pad_threshold: padThreshold,
        match_threshold: matchThreshold,
      }),
    });
  },

  audit: (limit = 100) => request(`/api/audit?limit=${encodeURIComponent(limit)}`),
  resolveUrl: (path) => new URL(path, `${API_BASE}/`).toString(),
};

export function describeResult(data) {
  if (!data || typeof data !== "object") {
    return {
      label: "Result received",
      explanation: "The backend did not return a structured result.",
      kind: "unknown",
      confidence: null,
    };
  }

  const rawLabel = [data.status, data.label, data.prediction, data.class_name, data.result]
    .find((value) => typeof value === "string" && value.trim());
  const label = rawLabel || "Result received";
  const normalized = label.toLowerCase();

  let kind = "unknown";
  if (normalized.includes("spoof")) kind = "spoof";
  else if (normalized.includes("unknown") || normalized.includes("no_match")) kind = "not-recognized";
  else if (normalized.includes("bona_fide") || normalized.includes("real")) kind = "real";
  else if (normalized.includes("identified") || normalized.includes("match")) kind = "recognized";

  return {
    label,
    explanation: data.explanation?.summary || data.message || "No explanation was provided.",
    kind,
    raw: data,
  };
}
