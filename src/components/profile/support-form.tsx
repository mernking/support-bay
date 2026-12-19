"use client";

import { ArrowRight, Heart } from "lucide-react";
import { useState } from "react";

const amounts = [5, 10, 25];

export function SupportForm({ creatorId, creatorName, projectId, allowMembership = true }: { creatorId: string; creatorName: string; projectId?: string; allowMembership?: boolean }) {
  const [amount, setAmount] = useState("10");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [membership, setMembership] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function startCheckout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const amountCents = Math.round(Number(amount) * 100);
    if (!Number.isFinite(amountCents) || amountCents < 100) {
      setError("Choose at least $1 to support this creator.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creatorId, ...(projectId ? { projectId } : {}), amountCents, message, anonymous, membership }),
      });
      const result = await response.json();
      if (!response.ok || !result.purchase_url) throw new Error(result.error || "Checkout couldn’t be started. Please try again.");
      window.location.assign(result.purchase_url);
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : "Checkout couldn’t be started. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <form className="creator-support-form" onSubmit={startCheckout}>
      {allowMembership && <div className="creator-support-choice" aria-label="Choose support frequency">
        <button type="button" className={!membership ? "is-selected" : ""} onClick={() => setMembership(false)}>One time</button>
        <button type="button" className={membership ? "is-selected" : ""} onClick={() => setMembership(true)}>Monthly</button>
      </div>}
      <p className="creator-form-label">Choose an amount</p>
      <div className="creator-amounts">{amounts.map((value) => <button type="button" className={amount === String(value) ? "is-selected" : ""} key={value} onClick={() => setAmount(String(value))}>${value}</button>)}</div>
      <label className="creator-form-label" htmlFor="support-custom-amount">Or enter your own amount</label>
      <label className={`creator-custom-amount${!amounts.includes(Number(amount)) ? " is-selected" : ""}`}><span>$</span><input id="support-custom-amount" type="number" min="1" step="0.01" placeholder="Type your amount" value={amount} onChange={(event) => setAmount(event.target.value)} aria-label="Custom support amount in US dollars" /></label>
      <label className="creator-form-label" htmlFor="support-message">Leave a note <span>Optional</span></label>
      <textarea id="support-message" className="creator-message-input" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} placeholder={`Send ${creatorName.split(" ")[0]} a little encouragement…`} />
      <label className="creator-anonymous"><input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} /><span>Keep my support anonymous</span></label>
      {error && <p className="creator-form-error" role="alert">{error}</p>}
      <button className="creator-support-submit" type="submit" disabled={isLoading}><Heart size={15} fill="currentColor" />{isLoading ? "Opening secure checkout…" : projectId ? "Support this project" : `Support ${creatorName.split(" ")[0]}`}<ArrowRight size={15} /></button>
      <p className="creator-secure-note">Secure checkout powered by Whop. Your card details never touch SupportBay.</p>
    </form>
  );
}
