"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { cancelOrder, deleteOrder } from "../actions";

// Cancel (accepted orders; e-mails the customer) and delete (any order; permanent, no e-mail).
// Used on the order board and in the history.
export function OrderActions({
  id,
  status,
  onDone,
}: {
  id: number;
  status: "new" | "accepted" | "completed" | "cancelled";
  onDone?: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const canCancel = status === "accepted" || status === "completed";

  function run(fn: () => Promise<void>) {
    startTransition(async () => {
      await fn();
      if (onDone) onDone();
      else router.refresh();
    });
  }

  return (
    <div className={`flex gap-3 text-xs ${pending ? "opacity-50" : ""}`}>
      {canCancel && (
        <button
          type="button"
          disabled={pending}
          className="text-muted underline hover:text-accent"
          onClick={() => {
            const reason = prompt(`Zrušit objednávku #${id}? Důvod pošleme zákazníkovi e-mailem:`, "");
            if (reason !== null) run(() => cancelOrder(id, reason));
          }}
        >
          Zrušit
        </button>
      )}
      <button
        type="button"
        disabled={pending}
        className="text-muted underline hover:text-accent"
        onClick={() => {
          if (confirm(`Smazat objednávku #${id} natrvalo? Zmizí i z historie a tržeb. Zákazník nedostane žádný e-mail.`)) {
            run(() => deleteOrder(id));
          }
        }}
      >
        Smazat
      </button>
    </div>
  );
}
