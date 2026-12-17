
export async function startCamera(videoElement) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error(
      "Camera access is unavailable. Use a supported browser on localhost or HTTPS."
    );
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: "user",
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
  });

  videoElement.srcObject = stream;

  await videoElement.play();

  return stream;
}

export function stopCamera(stream, videoElement) {
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
  }

  if (videoElement) {
    videoElement.srcObject = null;
  }
}

export function captureFrame(videoElement, quality = 0.9) {
  return new Promise((resolve, reject) => {
    if (
      !videoElement ||
      videoElement.readyState < 2 ||
      !videoElement.videoWidth
    ) {
      reject(new Error("The camera is not ready yet."));
      return;
    }

    const canvas = document.createElement("canvas");

    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;

    const context = canvas.getContext("2d");

    if (!context) {
      reject(new Error("Could not prepare the camera frame."));
      return;
    }

    context.drawImage(
      videoElement,
      0,
      0,
      canvas.width,
      canvas.height
    );

    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Could not capture the camera frame."));
        }
      },
      "image/jpeg",
      quality
    );
  });
}

export function blobToFile(blob, name = "captured-face.jpg") {
  return new File([blob], name, {
    type: blob.type || "image/jpeg",
  });
}
