"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, ExternalLink, Heart, ImagePlus, LoaderCircle, Save, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { ImageCropDialog, type CropTarget } from "./image-crop-dialog";

type SettingsFormProps = {
  name: string;
  bio: string;
  goalTitle: string;
  goalTarget: number | null;
  username: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
};

type CropState = { target: CropTarget; src: string } | null;

export function SettingsForm({
  name: initialName,
  bio: initialBio,
  goalTitle: initialGoalTitle,
  goalTarget: initialGoalTarget,
  username,
  avatarUrl: initialAvatarUrl,
  bannerUrl: initialBannerUrl,
}: SettingsFormProps) {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initialName);
  const [bio, setBio] = useState(initialBio);
  const [goalTitle, setGoalTitle] = useState(initialGoalTitle);
  const [goalTarget, setGoalTarget] = useState(initialGoalTarget ? (initialGoalTarget / 100).toFixed(2) : "");
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [bannerUrl, setBannerUrl] = useState(initialBannerUrl);
  const [crop, setCrop] = useState<CropState>(null);
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingKind, setUploadingKind] = useState<CropTarget | null>(null);
  const [removingKind, setRemovingKind] = useState<CropTarget | null>(null);

  function openCrop(file: File | undefined, target: CropTarget) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setHasError(true);
      setMessage("Please choose an image file.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setHasError(true);
      setMessage("That image is too large. Choose one smaller than 8 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setMessage("");
        setHasError(false);
        setCrop({ target, src: reader.result });
      }
    };
    reader.readAsDataURL(file);
  }

  async function uploadCroppedImage(file: File) {
    if (!crop) return;
    const target = crop.target;
    setCrop(null);
    setMessage("");
    setHasError(false);
    setUploadingKind(target);
    try {
      const formData = new FormData();
      formData.set("kind", target);
      formData.append("image", file);
      const response = await fetch("/api/uploads/profile-image", { method: "POST", body: formData });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Image upload failed.");
      if (!result.url) throw new Error("Upload finished without an image URL.");
      if (target === "avatar") setAvatarUrl(result.url);
      else setBannerUrl(result.url);
      setMessage(target === "avatar" ? "Profile picture updated." : "Banner updated.");
      router.refresh();
    } catch (error) {
      setHasError(true);
      setMessage(error instanceof Error ? error.message : "Image upload failed. Please try again.");
    } finally {
      setUploadingKind(null);
    }
  }

  async function removeImage(target: CropTarget) {
    setMessage("");
    setHasError(false);
    setRemovingKind(target);
    try {
      const response = await fetch(`/api/uploads/profile-image?kind=${target}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Image removal failed.");
      if (target === "avatar") setAvatarUrl(null);
      else setBannerUrl(null);
      setMessage(target === "avatar" ? "Profile picture removed." : "Banner removed.");
      router.refresh();
    } catch (error) {
      setHasError(true);
      setMessage(error instanceof Error ? error.message : "Image removal failed.");
    } finally {
      setRemovingKind(null);
    }
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setHasError(false);
    setIsSaving(true);
    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          bio,
          goalTitle,
          goalTarget: goalTarget.trim() ? Math.round(Number(goalTarget) * 100) : undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your changes couldn’t be saved.");
      setMessage("Your page details are saved.");
      router.refresh();
    } catch (error) {
      setHasError(true);
      setMessage(error instanceof Error ? error.message : "Your changes couldn’t be saved. Try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="dash-settings-grid">
      <section className="dash-panel">
        <div className="dash-panel-head"><h2 className="dash-panel-title">Your creator details</h2><Link href={`/u/${username}`} target="_blank" className="dash-panel-link">Preview <ExternalLink size={12} /></Link></div>

        <div className="profile-image-settings">
          {/* Live-accurate preview: mirrors /u/[username] hero (820px wrap, 160px cover, overlapping avatar). */}
          <div className="profile-live-preview" aria-label="Live preview of your creator page hero">
            <div className="profile-live-cover">
              {bannerUrl ? <img className="profile-live-banner" src={bannerUrl} alt="" /> : <><span className="creator-cover-sun" /><span className="creator-cover-hill creator-cover-hill-back" /><span className="creator-cover-hill creator-cover-hill-front" /><span className="creator-cover-label">A CREATOR, SUPPORTED</span></>}
              {uploadingKind === "banner" && <span className="profile-image-busy"><LoaderCircle size={15} className="spin" /> Uploading…</span>}
            </div>
            <div className="profile-live-details">
              <span className="profile-live-avatar">
                {avatarUrl ? <img src={avatarUrl} alt="" /> : name.slice(0, 1).toUpperCase()}
                {uploadingKind === "avatar" && <span className="profile-image-busy avatar-busy"><LoaderCircle size={14} className="spin" /> Uploading…</span>}
              </span>
              <div className="profile-live-heading">
                <div><strong>{name || "Your name"}</strong><small>@{username}</small></div>
                <span className="profile-live-badge">Creator</span>
              </div>
              <p className="profile-live-bio">{bio || "Your bio will appear here on your live page."}</p>
            </div>
          </div>
          <p className="profile-live-note">This is exactly how your banner and picture appear on your live page.</p>

          <div className="profile-image-card">
            <div className="profile-image-row">
              <button type="button" className="profile-image-button" onClick={() => bannerInputRef.current?.click()} disabled={uploadingKind !== null}>
                <ImagePlus size={14} /> {bannerUrl ? "Change banner" : "Add banner"}
              </button>
              {bannerUrl && <button type="button" className="profile-image-remove" onClick={() => removeImage("banner")} disabled={removingKind !== null}>{removingKind === "banner" ? <LoaderCircle size={13} className="spin" /> : <Trash2 size={13} />} Remove</button>}
              <small>Matches your live banner (820 × 160) · JPG, PNG, WebP or GIF · max 8 MB</small>
            </div>
            <input ref={bannerInputRef} className="sr-only" type="file" accept="image/*" onChange={(event) => { openCrop(event.target.files?.[0], "banner"); event.target.value = ""; }} />
          </div>

          <div className="profile-avatar-card">
            <span className="profile-avatar-preview">
              {avatarUrl ? <img src={avatarUrl} alt="" /> : name.slice(0, 1).toUpperCase()}
              {uploadingKind === "avatar" && <span className="profile-image-busy avatar-busy"><LoaderCircle size={15} className="spin" /> Uploading…</span>}
            </span>
            <div>
              <strong>Profile picture</strong>
              <p>Square crop, shown on your creator page and projects. The preview above shows it at live size.</p>
              <div className="profile-image-row compact">
                <button type="button" className="profile-image-button" onClick={() => avatarInputRef.current?.click()} disabled={uploadingKind !== null}>
                  <Camera size={14} /> {avatarUrl ? "Change picture" : "Add picture"}
                </button>
                {avatarUrl && <button type="button" className="profile-image-remove" onClick={() => removeImage("avatar")} disabled={removingKind !== null}>{removingKind === "avatar" ? <LoaderCircle size={13} className="spin" /> : <Trash2 size={13} />} Remove</button>}
              </div>
            </div>
            <input ref={avatarInputRef} className="sr-only" type="file" accept="image/*" onChange={(event) => { openCrop(event.target.files?.[0], "avatar"); event.target.value = ""; }} />
          </div>
        </div>

        <form className="dash-settings-form" onSubmit={save}>
          <label className="dash-settings-field"><span>Display name</span><input className="dash-settings-input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} /></label>
          <label className="dash-settings-field"><span>About your work</span><textarea className="dash-settings-input" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} placeholder="Tell supporters what you make and why it matters." /><small className="dash-settings-note">A few words help new supporters get to know you. {bio.length}/500</small></label>
          <label className="dash-settings-field"><span>What are you working toward?</span><input className="dash-settings-input" value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} maxLength={100} placeholder="A new camera, a first album, more studio time…" /></label>
          <label className="dash-settings-field"><span>Goal amount (USD)</span><input className="dash-settings-input" value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} type="number" min="1" step="0.01" placeholder="500.00" /><small className="dash-settings-note">Leave blank if you don’t have a goal to share.</small></label>
          {message && <p className={`dash-save-status${hasError ? " is-error" : ""}`} role={hasError ? "alert" : "status"}>{message}</p>}
          <div><button className="dash-action" type="submit" disabled={isSaving}><Save size={14} />{isSaving ? "Saving…" : "Save changes"}</button></div>
        </form>
      </section>
      <aside className="dash-side-note"><span><Heart size={15} fill="currentColor" /></span><h3>Your page, your story.</h3><p>A clear photo, a warm bio, and a goal give supporters a reason to join you. Changes show up on your public page after you save.</p><div className="dash-progress"><span style={{ width: `${Math.max(20, Math.min(100, (name ? 20 : 0) + (bio ? 25 : 0) + (goalTitle ? 15 : 0) + (goalTarget ? 10 : 0) + (avatarUrl ? 15 : 0) + (bannerUrl ? 15 : 0)))}%` }} /></div></aside>

      {crop && <ImageCropDialog imageSrc={crop.src} target={crop.target} onCancel={() => setCrop(null)} onConfirm={uploadCroppedImage} />}
    </div>
  );
}
