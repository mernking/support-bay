"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Send } from "lucide-react";

export function PayoutRequestForm({ availableCents }: { availableCents: number }) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(""); setHasError(false); setIsSubmitting(true);
    try {
      const amountCents = Math.round(Number(amount) * 100);
      if (!Number.isFinite(amountCents) || amountCents <= 0) throw new Error("Enter an amount greater than $0.");
      const response = await fetch("/api/payouts/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountCents, note }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your payout request could not be recorded.");
      setAmount(""); setNote("");
      setMessage(result.transferStatus === "processing" ? "Payout sent to Whop for processing." : "Payout requested. We’ll process it from your Whop balance.");
      router.refresh();
    } catch (error) {
      setHasError(true);
      setMessage(error instanceof Error ? error.message : "Your payout request could not be recorded.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="dash-settings-form" onSubmit={submit}>
      <label className="dash-settings-field">
        <span>Amount available to request</span>
        <input className="dash-settings-input" type="number" min="1" step="0.01" placeholder={`Up to $${(availableCents / 100).toFixed(2)}`} value={amount} onChange={(event) => setAmount(event.target.value)} required />
        <small className="dash-settings-note">This is your paid support total minus amounts already requested or paid out.</small>
      </label>
      <label className="dash-settings-field">
        <span>Note (optional)</span>
        <input className="dash-settings-input" value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} placeholder="Anything we should know?" />
      </label>
      {message && <p className={`dash-save-status${hasError ? " is-error" : ""}`} role={hasError ? "alert" : "status"}>{message}</p>}
      <div><button className="dash-action" type="submit" disabled={isSubmitting || availableCents <= 0}>{isSubmitting ? <LoaderCircle size={14} className="spin" /> : <Send size={14} />}{isSubmitting ? "Requesting…" : "Request payment"}</button></div>
      {availableCents <= 0 && <p className="dash-settings-note">No balance available yet. Completed support will appear here.</p>}
    </form>
  );
}
