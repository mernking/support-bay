"use client";

import Link from "next/link";
import { ExternalLink, Heart, Save } from "lucide-react";
import { useState } from "react";

type SettingsFormProps = {
  name: string;
  bio: string;
  goalTitle: string;
  goalTarget: number | null;
  username: string;
};

export function SettingsForm({ name: initialName, bio: initialBio, goalTitle: initialGoalTitle, goalTarget: initialGoalTarget, username }: SettingsFormProps) {
  const [name, setName] = useState(initialName);
  const [bio, setBio] = useState(initialBio);
  const [goalTitle, setGoalTitle] = useState(initialGoalTitle);
  const [goalTarget, setGoalTarget] = useState(initialGoalTarget ? (initialGoalTarget / 100).toFixed(2) : "");
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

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
        <form className="dash-settings-form" onSubmit={save}>
          <label className="dash-settings-field"><span>Display name</span><input className="dash-settings-input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} /></label>
          <label className="dash-settings-field"><span>About your work</span><textarea className="dash-settings-input" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} placeholder="Tell supporters what you make and why it matters." /><small className="dash-settings-note">A few words help new supporters get to know you. {bio.length}/500</small></label>
          <label className="dash-settings-field"><span>What are you working toward?</span><input className="dash-settings-input" value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} maxLength={100} placeholder="A new camera, a first album, more studio time…" /></label>
          <label className="dash-settings-field"><span>Goal amount (USD)</span><input className="dash-settings-input" value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} type="number" min="1" step="0.01" placeholder="500.00" /><small className="dash-settings-note">Leave blank if you don’t have a goal to share.</small></label>
          {message && <p className={`dash-save-status${hasError ? " is-error" : ""}`} role={hasError ? "alert" : "status"}>{message}</p>}
          <div><button className="dash-action" type="submit" disabled={isSaving}><Save size={14} />{isSaving ? "Saving…" : "Save changes"}</button></div>
        </form>
      </section>
      <aside className="dash-side-note"><span><Heart size={15} fill="currentColor" /></span><h3>Your page, your story.</h3><p>A clear photo, a warm bio, and a goal give supporters a reason to join you. Changes show up on your public page after you save.</p><div className="dash-progress"><span style={{ width: `${Math.max(15, Math.min(100, (name ? 25 : 0) + (bio ? 35 : 0) + (goalTitle ? 25 : 0) + (goalTarget ? 15 : 0)))}%` }} /></div></aside>
    </div>
  );
}
