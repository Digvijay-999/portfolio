"use client";

import { useActionState } from "react";
import { sendMessage, type ContactState } from "@/app/actions";

const field =
  "mt-1.5 w-full rounded-lg border border-line bg-raised px-3.5 py-2.5 text-ink placeholder:text-quiet/70 outline-none transition-colors focus:border-quiet";

/** Rendered only when RESEND_API_KEY and CONTACT_TO_EMAIL are set. "Sent" shows only after Resend accepts. */
export default function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendMessage, null);

  if (state?.ok) {
    return (
      <p role="status" className="mt-10 max-w-[32rem] rounded-xl border border-line bg-raised p-5 text-ink">
        Thanks. Your message reached my inbox, and I&apos;ll reply by email.
      </p>
    );
  }

  return (
    <form key={state ? JSON.stringify(state.values) : "new"} action={action} className="mt-10 grid max-w-[36rem] gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-quiet">
          Name
          <input name="name" required maxLength={100} autoComplete="name" defaultValue={state?.values?.name} className={field} />
        </label>
        <label className="text-sm text-quiet">
          Email
          <input name="email" type="email" required maxLength={200} autoComplete="email" defaultValue={state?.values?.email} className={field} />
        </label>
      </div>
      <label className="text-sm text-quiet">
        Message
        <textarea name="message" required minLength={10} maxLength={5000} rows={5} defaultValue={state?.values?.message} className={field} />
      </label>
      {/* Honeypot: hidden from people and assistive tech; bots fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input name="hp_x" tabIndex={-1} autoComplete="new-password" />
        </label>
      </div>
      {state?.error ? (
        <p role="alert" className="text-sm text-accent">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 w-fit items-center rounded-full bg-ink px-6 text-sm font-medium text-bg transition-colors hover:bg-accent disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
