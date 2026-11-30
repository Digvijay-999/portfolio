"use server";

import { headers } from "next/headers";
import { Resend } from "resend";

export type ContactState = { ok: boolean; error?: string; values?: { name: string; email: string; message: string } } | null;

// shortcut: per-instance memory, so the limit is per server instance, not global; move to Redis/KV if abused.
// Keys come from x-forwarded-for, which Vercel overwrites; self-hosted, put a proxy in front that does the same.
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 3;

function limited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  for (const [k, ts] of hits) if (!ts.some((t) => now - t < WINDOW_MS)) hits.delete(k);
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
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  const values = { name, email, message };
  const fail = (error: string): ContactState => ({ ok: false, error, values });

  if (String(form.get("hp_x") ?? "").trim()) return fail("Message not sent.");
  if (!name || name.length > 100 || /[\x00-\x1f]/.test(name)) return fail("Please add your name (up to 100 characters).");
  if (!EMAIL.test(email) || email.length > 200) return fail("That email address doesn't look right.");
  if (message.length < 10 || message.length > 5000) return fail("Please write a message between 10 and 5,000 characters.");

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (limited(ip)) return fail("Too many messages in a short time. Please try again later, or email me.");

  try {
    const { error } = await new Resend(key).emails.send({
      from: process.env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>",
      to,
      replyTo: email,
      subject: `Portfolio message from ${name}`,
      text: `${message}\n\n— ${name} <${email}>`,
    });
    if (error) {
      console.error("[contact] Resend refused the message:", error.name, error.message);
      return fail("The message could not be sent. Please email me directly.");
    }
  } catch (e) {
    console.error("[contact] sending failed:", e);
    return fail("The message could not be sent. Please email me directly.");
  }
  return { ok: true };
}
