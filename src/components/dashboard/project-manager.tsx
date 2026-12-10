"use client";

import Link from "next/link";
import { ArrowUpRight, Check, Eye, ImagePlus, LoaderCircle, MessageCircle, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { ImageCropDialog } from "./image-crop-dialog";
import { useRouter } from "next/navigation";

export type ManagedProject = {
  id: string;
  title: string;
  body: string;
  goalTarget: number | null;
  goalCurrent: number;
  imageUrl: string | null;
  commentsEnabled: boolean;
  createdAt: string;
};

export function ProjectManager({ initialProjects }: { initialProjects: ManagedProject[] }) {
  const [projects, setProjects] = useState(initialProjects);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [goalAmount, setGoalAmount] = useState("");
  const [commentsEnabled, setCommentsEnabled] = useState(true);
  const [error, setError] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [cropProjectId, setCropProjectId] = useState<string | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [imageBusyId, setImageBusyId] = useState<string | null>(null);
  const [draftImageFile, setDraftImageFile] = useState<File | null>(null);
  const [draftImagePreview, setDraftImagePreview] = useState<string | null>(null);
  const [draftCropSrc, setDraftCropSrc] = useState<string | null>(null);
  const draftImageInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function createProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsCreating(true);
    let createdProjectId: string | null = null;
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, goalTarget: goalAmount.trim() ? Math.round(Number(goalAmount) * 100) : null, commentsEnabled }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your project could not be published.");
      createdProjectId = result.project?.id ?? null;

      let imageUrl: string | null = result.project?.imageUrl ?? null;
      if (draftImageFile && createdProjectId) {
        const formData = new FormData();
        formData.append("image", draftImageFile);
        const imageResponse = await fetch(`/api/projects/${createdProjectId}/image`, { method: "POST", body: formData });
        const imageResult = await imageResponse.json();
        if (!imageResponse.ok) throw new Error(imageResult.error || "Project was created, but its image could not be uploaded.");
        imageUrl = imageResult.url ?? imageUrl;
      }

      const newProject: ManagedProject = {
        id: createdProjectId ?? `temp-${Date.now()}`,
        title: result.project?.title ?? title,
        body: result.project?.body ?? body,
        goalTarget: result.project?.goalTarget ?? (goalAmount.trim() ? Math.round(Number(goalAmount) * 100) : null),
        goalCurrent: result.project?.goalCurrent ?? 0,
        imageUrl,
        commentsEnabled: result.project?.commentsEnabled ?? commentsEnabled,
        createdAt: result.project?.createdAt ?? new Date().toISOString(),
      };
      // Show it in the dashboard list immediately — no page refresh needed.
      setProjects((current) => [newProject, ...current]);
      setTitle("");
      setBody("");
      setGoalAmount("");
      setCommentsEnabled(true);
      setDraftImageFile(null);
      setDraftImagePreview(null);
    } catch (createError) {
      setError(
        createdProjectId
          ? "Your project was published, but its image failed. You can add it from the project card."
          : createError instanceof Error ? createError.message : "Your project could not be published.",
      );
      if (createdProjectId) {
        // Keep the published project visible even if only the image step failed.
        const publishedId = createdProjectId;
        setProjects((current) =>
          current.some((item) => item.id === publishedId)
            ? current
            : [{ id: publishedId, title, body, goalTarget: goalAmount.trim() ? Math.round(Number(goalAmount) * 100) : null, goalCurrent: 0, imageUrl: null, commentsEnabled, createdAt: new Date().toISOString() }, ...current],
        );
      }
    } finally {
      setIsCreating(false);
    }
  }

  function handleDraftImageChosen(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Please choose an image file."); return; }
    if (file.size > 8 * 1024 * 1024) { setError("That image is too large. Choose one smaller than 8 MB."); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") setDraftCropSrc(reader.result); };
    reader.readAsDataURL(file);
  }

  function confirmDraftCrop(file: File) {
    setDraftCropSrc(null);
    setDraftImageFile(file);
    setDraftImagePreview(URL.createObjectURL(file));
    setError("");
  }

  function clearDraftImage() {
    if (draftImagePreview) URL.revokeObjectURL(draftImagePreview);
    setDraftImageFile(null);
    setDraftImagePreview(null);
  }

  function chooseProjectImage(projectId: string) {
    setCropProjectId(projectId);
    imageInputRef.current?.click();
  }

  function handleProjectImageChosen(file: File | undefined) {
    if (!file || !cropProjectId) return;
    if (!file.type.startsWith("image/")) { setError("Please choose an image file."); return; }
    if (file.size > 8 * 1024 * 1024) { setError("That image is too large. Choose one smaller than 8 MB."); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") setCropSrc(reader.result); };
    reader.readAsDataURL(file);
  }

  async function uploadProjectImage(file: File) {
    if (!cropProjectId) return;
    const projectId = cropProjectId;
    setCropSrc(null);
    setCropProjectId(null);
    setError("");
    setImageBusyId(projectId);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const response = await fetch(`/api/projects/${projectId}/image`, { method: "POST", body: formData });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Image upload failed.");
      setProjects((current) => current.map((item) => item.id === projectId ? { ...item, imageUrl: result.url } : item));
      router.refresh();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Image upload failed.");
    } finally {
      setImageBusyId(null);
    }
  }

  async function removeProjectImage(project: ManagedProject) {
    setError("");
    setImageBusyId(project.id);
    try {
      const response = await fetch(`/api/projects/${project.id}/image`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Image removal failed.");
      setProjects((current) => current.map((item) => item.id === project.id ? { ...item, imageUrl: null } : item));
      router.refresh();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Image removal failed.");
    } finally {
      setImageBusyId(null);
    }
  }

  async function toggleComments(project: ManagedProject) {
    setError("");
    const nextValue = !project.commentsEnabled;
    const response = await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentsEnabled: nextValue }),
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || "Comment settings could not be changed.");
      return;
    }
    setProjects((current) => current.map((item) => item.id === project.id ? { ...item, commentsEnabled: nextValue } : item));
    router.refresh();
  }

  async function removeProject(project: ManagedProject) {
    if (!window.confirm(`Delete “${project.title}”? This also removes its comments.`)) return;
    setError("");
    const response = await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || "The project could not be deleted.");
      return;
    }
    setProjects((current) => current.filter((item) => item.id !== project.id));
    router.refresh();
  }

  return (
    <div className="dash-project-layout">
      <section className="dash-panel dash-project-create">
        <div className="dash-panel-head"><div><h2 className="dash-panel-title">Start a project</h2><p className="dash-summary">Share what you’re working on and invite people in.</p></div><span className="dash-project-plus"><Plus size={16} /></span></div>
        <form className="dash-settings-form" onSubmit={createProject}>
          <div className="dash-project-image-area">
            {draftImagePreview ? (
              <div className="dash-project-image-preview">
                <img src={draftImagePreview} alt="Project banner preview" />
                <span className="dash-project-image-preview-tag">Banner ready</span>
              </div>
            ) : (
              <div className="dash-project-image-empty" aria-hidden="true"><ImagePlus size={22} /><span>Your project banner will appear here</span></div>
            )}
            <div className="dash-project-image-actions">
              <button type="button" className="profile-image-button" onClick={() => draftImageInputRef.current?.click()} disabled={isCreating}>
                <ImagePlus size={14} /> {draftImagePreview ? "Change image" : "Add project image"}
              </button>
              {draftImagePreview && <button type="button" className="profile-image-remove" onClick={clearDraftImage} disabled={isCreating}><Trash2 size={13} /> Remove</button>}
              <small>{draftImagePreview ? "Cropped and ready — it uploads when you publish." : "Optional. Leave empty to use the default cover. You’ll crop it before publishing."}</small>
            </div>
            <input ref={draftImageInputRef} className="sr-only" type="file" accept="image/*" onChange={(event) => { handleDraftImageChosen(event.target.files?.[0]); event.target.value = ""; }} />
          </div>
          <label className="dash-settings-field"><span>Project title</span><input className="dash-settings-input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="A first short film, a new album…" minLength={3} maxLength={120} required /></label>
          <label className="dash-settings-field"><span>Tell the story</span><textarea className="dash-settings-input" value={body} onChange={(event) => setBody(event.target.value)} placeholder="What are you making? What would support help you do?" minLength={10} maxLength={5000} required /><small className="dash-settings-note">A clear story helps supporters understand the work. {body.length}/5000</small></label>
          <label className="dash-settings-field"><span>Optional funding goal (USD)</span><input className="dash-settings-input" type="number" min="1" step="0.01" value={goalAmount} onChange={(event) => setGoalAmount(event.target.value)} placeholder="750.00" /></label>
          <label className="dash-project-checkbox"><input type="checkbox" checked={commentsEnabled} onChange={(event) => setCommentsEnabled(event.target.checked)} /><span><strong>Allow comments</strong><small>Anyone can leave a comment on this project.</small></span></label>
          {error && <p className="dash-save-status is-error" role="alert">{error}</p>}
          <button className="dash-action" type="submit" disabled={isCreating}><Plus size={14} />{isCreating ? "Publishing…" : "Publish project"}</button>
        </form>
      </section>

      <section className="dash-panel dash-projects-list">
        <div className="dash-panel-head"><div><h2 className="dash-panel-title">Your projects</h2><p className="dash-summary">{projects.length} {projects.length === 1 ? "project" : "projects"} shared with your community</p></div></div>
        {!projects.length ? <div className="dash-empty"><strong>Your next project starts with a post.</strong>Tell your community what you’re making and let them be part of it.</div> : <div className="dash-project-items">{projects.map((project) => <article className="dash-project-item" key={project.id}>
          <div className="dash-project-copy">{project.imageUrl ? <img className="dash-project-thumb" src={project.imageUrl} alt="" /> : <span className="dash-project-thumb dash-project-thumb-default" aria-hidden="true"><ImagePlus size={16} /></span>}<span className="dash-project-kicker">PROJECT · {new Date(project.createdAt).toLocaleDateString("en", { month: "short", day: "numeric" })}</span><h3>{project.title}</h3><p>{project.body}</p>{project.goalTarget ? <span className="dash-project-goal-wrap"><small className="dash-project-goal">${(project.goalCurrent / 100).toFixed(2)} raised of ${(project.goalTarget / 100).toFixed(2)}</small><span className="dash-project-goal-track"><span style={{ width: `${Math.min(100, Math.round((project.goalCurrent / project.goalTarget) * 100))}%` }} /></span></span> : <small className="dash-project-nogoal">No funding goal yet — supporters can still give.</small>}</div>
          <div className="dash-project-tools"><button onClick={() => chooseProjectImage(project.id)} aria-label={`${project.imageUrl ? "Change" : "Add"} image for ${project.title}`} title={project.imageUrl ? "Change project image" : "Add project image"} disabled={imageBusyId !== null}>{imageBusyId === project.id ? <LoaderCircle size={14} className="spin" /> : <ImagePlus size={14} />}</button>{project.imageUrl && <button onClick={() => removeProjectImage(project)} aria-label={`Remove image from ${project.title}`} title="Remove project image" disabled={imageBusyId !== null}><Trash2 size={13} /></button>}<Link href={`/projects/${project.id}`} target="_blank" aria-label={`View ${project.title}`} title="View project"><Eye size={15} /></Link><button onClick={() => toggleComments(project)} aria-label={`${project.commentsEnabled ? "Disable" : "Enable"} comments for ${project.title}`} title={project.commentsEnabled ? "Comments on" : "Comments off"}><MessageCircle size={15} className={project.commentsEnabled ? "is-on" : ""} />{project.commentsEnabled && <Check size={10} className="dash-project-check" />}</button><button onClick={() => removeProject(project)} aria-label={`Delete ${project.title}`} title="Delete project"><Trash2 size={14} /></button><Link href={`/projects/${project.id}`} target="_blank" className="dash-project-open">Open <ArrowUpRight size={12} /></Link></div>
        </article>)}</div>}
      </section>
      <input ref={imageInputRef} className="sr-only" type="file" accept="image/*" onChange={(event) => { handleProjectImageChosen(event.target.files?.[0]); event.target.value = ""; }} />
      {draftCropSrc && <ImageCropDialog imageSrc={draftCropSrc} target="banner" onCancel={() => setDraftCropSrc(null)} onConfirm={confirmDraftCrop} />}
      {cropSrc && cropProjectId && <ImageCropDialog imageSrc={cropSrc} target="banner" onCancel={() => { setCropSrc(null); setCropProjectId(null); }} onConfirm={uploadProjectImage} />}
    </div>
  );
}
