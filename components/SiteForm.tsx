"use client";

import { useEffect, useState, type FormEvent } from "react";

type Kind = "contact" | "volunteer";

const FORMS: Record<Kind, { name: string; submit: string; sent: string }> = {
  contact: {
    name: "contact",
    submit: "Send message",
    sent: "Thanks, your message is on its way. We'll reply by email.",
  },
  volunteer: {
    name: "volunteer",
    submit: "Sign me up",
    sent: "Thanks for offering to help. We'll be in touch by email about upcoming events.",
  },
};

// Netlify Forms: the static HTML carries data-netlify, so Netlify picks the form up at deploy.
// With JavaScript the form posts in the background; without it, it posts natively to `path?sent=1`.
export function SiteForm({ kind, path }: { kind: Kind; path: string }) {
  const form = FORMS[kind];
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("sent")) setState("sent");
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    const data = new URLSearchParams();
    new FormData(e.currentTarget).forEach((v, k) => data.append(k, String(v)));
    try {
      const res = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: data.toString(),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "sent")
    return (
      <p className="site-form-sent panel" role="status">
        {form.sent}
      </p>
    );

  return (
    <form
      name={form.name}
      method="POST"
      action={`${path}?sent=1`}
      data-netlify="true"
      netlify-honeypot="company"
      className="site-form panel"
      onSubmit={onSubmit}
    >
      <input type="hidden" name="form-name" value={form.name} />
      <p className="site-form-trap" aria-hidden="true">
        <label>
          Leave this empty <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </p>
      <label>
        Name
        <input name="name" required autoComplete="name" />
      </label>
      <label>
        Email
        <input name="email" type="email" required autoComplete="email" />
      </label>
      {kind === "volunteer" ? (
        <>
          <label>
            <span>
              Phone <span className="muted">(optional)</span>
            </span>
            <input name="phone" type="tel" autoComplete="tel" />
          </label>
          <label>
            <span>
              Which event would you like to help at? <span className="muted">(optional)</span>
            </span>
            <input name="event" />
          </label>
          <label>
            <span>
              Anything else we should know? <span className="muted">(optional)</span>
            </span>
            <textarea name="message" rows={4} />
          </label>
        </>
      ) : (
        <label>
          Message
          <textarea name="message" rows={6} required />
        </label>
      )}
      {state === "error" ? (
        <p className="site-form-error" role="alert">
          That didn&apos;t send. Please try again, or email info@runivore.com.
        </p>
      ) : null}
      <button type="submit" className="btn" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : form.submit}
      </button>
    </form>
  );
}
