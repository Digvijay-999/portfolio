"use server";

import { headers } from "next/headers";
import { Resend } from "resend";

export type ContactState = { ok: boolean; error?: string } | null;

// shortcut: per-instance memory, so the limit is per server instance, not global; move to Redis/KV if abused.
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 3;

function limited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return true;
  recent.push(now);
  hits.set(key, recent);
  return false;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendMessage(_prev: ContactState, form: FormData): Promise<ContactState> {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!key || !to) return { ok: false, error: "The form is switched off. Please email me directly." };

  // Honeypot: people never see or fill this field; bots that do get a refusal and nothing is sent.
  if (String(form.get("company") ?? "").trim()) return { ok: false, error: "Message not sent." };

  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  if (!name || name.length > 100) return { ok: false, error: "Please add your name (up to 100 characters)." };
  if (!EMAIL.test(email) || email.length > 200) return { ok: false, error: "That email address doesn't look right." };
  if (message.length < 10 || message.length > 5000)
    return { ok: false, error: "Please write a message between 10 and 5,000 characters." };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (limited(ip)) return { ok: false, error: "Too many messages in a short time. Please try again later, or email me." };

  try {
    const { error } = await new Resend(key).emails.send({
      from: process.env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>",
      to,
      replyTo: email,
      subject: `Portfolio message from ${name}`,
      text: `${message}\n\n— ${name} <${email}>`,
    });
    if (error) return { ok: false, error: "The message could not be sent. Please email me directly." };
  } catch {
    return { ok: false, error: "The message could not be sent. Please email me directly." };
  }
  return { ok: true };
}
