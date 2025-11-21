type VideoComposerInput = {
  canvas: HTMLCanvasElement | null;
  imageUrl: string;
  durationMs?: number;
  fps?: number;
};

/**
 * Synthesizes a subtle zoom-and-pan motion clip from a still image.
 */
export async function generateVideoFromImage({
  canvas,
  imageUrl,
  durationMs = 5000,
  fps = 30,
}: VideoComposerInput): Promise<string> {
  if (!canvas) {
    throw new Error("Video canvas is not ready yet. Please retry.");
  }

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Unable to initialize drawing context.");
  }

  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error("Could not fetch the generated image for motion build.");
  }

  const blob = await response.blob();
  const blobUrl = URL.createObjectURL(blob);

  try {
    const image = await loadImage(blobUrl);
    const stream = canvas.captureStream(fps);

    const mimeType = selectMimeType();
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 8_000_000,
    });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data?.size > 0) {
        chunks.push(event.data);
      }
    };

    const videoPromise = new Promise<string>((resolve, reject) => {
      recorder.onstop = () => {
        const videoBlob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(videoBlob);
        resolve(url);
      };
      recorder.onerror = () => reject(new Error("Video recorder failed."));
    });

    recorder.start();

    const start = performance.now();
    const end = start + durationMs;
    const zoomStart = 1;
    const zoomEnd = 1.12;

    const animate = (timestamp: number) => {
      const clamped = Math.min(timestamp, end);
      const progress = (clamped - start) / durationMs;
      const easing = easeInOutCubic(progress);
      const zoom = zoomStart + (zoomEnd - zoomStart) * easing;

      context.save();
      context.clearRect(0, 0, canvas.width, canvas.height);

      const scaledWidth = image.width * zoom;
      const scaledHeight = image.height * zoom;

      const offsetX = (scaledWidth - canvas.width) * 0.5 * easing;
      const offsetY = (scaledHeight - canvas.height) * 0.5 * (1 - easing);

      context.drawImage(
        image,
        -offsetX,
        -offsetY,
        scaledWidth,
        scaledHeight
      );
      context.restore();

      if (timestamp < end) {
        requestAnimationFrame(animate);
      } else {
        recorder.stop();
      }
    };

    // kickstart animation loop
    requestAnimationFrame(animate);

    return await videoPromise;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.src = url;
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to decode the generated image."));
  });

const selectMimeType = (): string => {
  const candidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  const supported = candidates.find((mime) => MediaRecorder.isTypeSupported(mime));
  if (!supported) {
    throw new Error("This browser cannot record WebM videos.");
  }
  return supported;
};

const easeInOutCubic = (value: number) =>
  value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
