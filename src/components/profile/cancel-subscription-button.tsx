"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, XCircle } from "lucide-react";

export function CancelSubscriptionButton({ membershipId }: { membershipId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState("");

  async function cancel(mode: "period_end" | "immediate") {
    setError("");
    setIsCancelling(true);
    try {
      const response = await fetch("/api/memberships/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ membershipId, mode }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not cancel your subscription.");
      setConfirming(false);
      router.refresh();
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : "Could not cancel your subscription.");
    } finally {
      setIsCancelling(false);
    }
  }

  if (!confirming) {
    return (
      <button type="button" className="subscription-cancel-link" onClick={() => setConfirming(true)}>
        <XCircle size={13} /> Cancel subscription
      </button>
    );
  }

  return (
    <div className="subscription-cancel-confirm" role="group" aria-label="Confirm cancellation">
      <p>Cancel this monthly support?</p>
      <div>
        <button type="button" onClick={() => cancel("period_end")} disabled={isCancelling}>
          {isCancelling ? <LoaderCircle size={13} className="spin" /> : null} End at period end
        </button>
        <button type="button" className="is-danger" onClick={() => cancel("immediate")} disabled={isCancelling}>
          Cancel now
        </button>
        <button type="button" onClick={() => setConfirming(false)} disabled={isCancelling}>Keep supporting</button>
      </div>
      <small>You keep access until the current period ends with “End at period end”. No refunds are issued automatically by SupportBay.</small>
      {error && <p className="creator-form-error" role="alert">{error}</p>}
    </div>
  );
}
