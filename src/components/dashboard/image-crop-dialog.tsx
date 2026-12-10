"use client";

import Cropper, { type Area } from "react-easy-crop";
import { Check, X, ZoomIn } from "lucide-react";
import { useState } from "react";

export type CropTarget = "avatar" | "banner";

type ImageCropDialogProps = {
  imageSrc: string;
  target: CropTarget;
  onCancel: () => void;
  onConfirm: (file: File) => void;
};

function createImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", reject);
    image.src = src;
  });
}

async function cropImageToFile(imageSrc: string, area: Area, target: CropTarget) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image cropping is not available in this browser.");

  const outputWidth = target === "avatar" ? 512 : 1600;
  // Live cover renders at 820x160 (approx 5.125:1) on desktop. Crop to that
  // ratio so object-fit: cover on the public page never re-crops the image.
  const outputHeight = target === "avatar" ? 512 : Math.round(1600 / (820 / 160));
  canvas.width = outputWidth;
  canvas.height = outputHeight;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, outputWidth, outputHeight);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  if (!blob) throw new Error("Could not crop that image. Try a smaller or different file.");
  return new File([blob], `${target}.jpg`, { type: "image/jpeg" });
}

export function ImageCropDialog({ imageSrc, target, onCancel, onConfirm }: ImageCropDialogProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [error, setError] = useState("");
  const [isWorking, setIsWorking] = useState(false);
  const isAvatar = target === "avatar";

  async function confirmCrop() {
    if (!area) return;
    setError("");
    setIsWorking(true);
    try {
      onConfirm(await cropImageToFile(imageSrc, area, target));
    } catch (cropError) {
      setError(cropError instanceof Error ? cropError.message : "Could not crop that image.");
      setIsWorking(false);
    }
  }

  return (
    <div className="image-crop-backdrop" role="presentation" onClick={onCancel}>
      <section className="image-crop-dialog" role="dialog" aria-modal="true" aria-label={isAvatar ? "Crop profile picture" : "Crop banner"} onClick={(event) => event.stopPropagation()}>
        <header>
          <div>
            <h3>{isAvatar ? "Crop profile picture" : "Crop banner"}</h3>
            <p>Drag to reposition and use the slider to zoom. {isAvatar ? "A square works best." : "This matches your live page banner exactly."}</p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Cancel cropping"><X size={17} /></button>
        </header>

        <div className={`image-crop-stage ${isAvatar ? "is-avatar" : "is-banner"}`}>
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={isAvatar ? 1 : 820 / 160}
            onCropChange={setCrop}
            onCropComplete={(_, croppedArea) => setArea(croppedArea)}
            onZoomChange={setZoom}
          />
        </div>

        <label className="image-crop-zoom">
          <ZoomIn size={16} />
          <span>Zoom</span>
          <input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
        </label>

        {error && <p className="auth-error image-crop-error" role="alert">{error}</p>}

        <footer>
          <button type="button" className="image-crop-cancel" onClick={onCancel} disabled={isWorking}>Cancel</button>
          <button type="button" className="image-crop-confirm" onClick={confirmCrop} disabled={!area || isWorking}>
            <Check size={15} />{isWorking ? "Preparing…" : "Use this image"}
          </button>
        </footer>
      </section>
    </div>
  );
}
