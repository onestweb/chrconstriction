"use client";

/* ==================================================================
   ENQUIRY ENGINE (the same behaviour as the onest website's form)
   ------------------------------------------------------------------
   Each site designs its own step form; this file is how every one of
   them behaves:

     const f = useStepForm({ steps: ["Service", "Details", "You"], initial: {...} });

   1. Steps wait for the visitor: picking something never jumps ahead,
      they press Continue. Back goes one step back, and the progress
      always shows the step they are on (going back to step 1 shows
      step 1 again).
   2. Every way of sending saves the enquiry to the CRM first
      (POST {NEXT_PUBLIC_CRM_URL}/api/lead), tagged with the button:
        send       "Send enquiry": the thank-you shows only after the
                   CRM confirms the save; if it fails, the form says so
                   and offers WhatsApp instead.
        whatsapp   saves in the background, then opens WhatsApp with
                   the whole enquiry written in.
        email      the same, with the visitor's email app.
   3. A hidden "company" box catches bots: the CRM ignores anything
      that fills it in. One submissionId per form, so a double tap or a
      retry is saved once.

   The CRM decides which company the lead belongs to from the
   website's own address, so nothing secret is kept on the site.
   NEXT_PUBLIC_CRM_URL is read at build time, e.g.
   https://crm-demo.example.co.za. Without it, saving fails honestly
   and the visitor is offered WhatsApp.
   ================================================================== */

import { useEffect, useRef, useState } from "react";

export type Via = "send" | "whatsapp" | "email";

/** What every site sends. Site-specific answers go in `details`. */
export type Lead = {
  name: string;
  phone: string;
  email?: string;
  town?: string;
  services?: string[];
  budget?: string;
  timing?: string;
  about?: string;
  details?: Record<string, string | string[] | boolean>;
};

export const CRM_URL = (process.env.NEXT_PUBLIC_CRM_URL ?? "").trim().replace(/\/$/, "");

/** Sends one enquiry to the CRM. Never throws; true only when the CRM confirms the save. */
export async function saveLead(lead: Lead & { via: Via; company: string; submissionId: string }, timeoutMs = 8000): Promise<boolean> {
  if (!CRM_URL) return false;
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${CRM_URL}/api/lead`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...lead, page: window.location.pathname }),
      keepalive: true,
      signal: ctrl.signal,
      mode: "cors",
      credentials: "omit",
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

export type Errors = Record<string, string>;

/** The usual checks on the details step: a name, a reachable phone number, a valid email if given. */
export function checkContact(c: { name: string; phone: string; email?: string; consent?: boolean }, needConsent = false): Errors {
  const e: Errors = {};
  if (c.name.trim().length < 2) e.name = "Please enter your name.";
  if (c.phone.replace(/\D/g, "").length < 9) e.phone = "Please enter a phone number we can reach you on.";
  if (c.email && c.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) e.email = "That email address doesn't look right. You can also leave it empty.";
  if (needConsent && !c.consent) e.consent = "Please tick the box so we may contact you about this enquiry.";
  return e;
}

/** Join message lines: drops false/null/undefined, keeps "" as a blank line, never more than one blank line in a row. */
export const joinLines = (parts: (string | false | null | undefined)[]) =>
  parts
    .filter((l): l is string => typeof l === "string")
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/** WhatsApp link with a message written in. */
export const waLink = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

/** Email link with a subject and body written in. */
export const mailLink = (to: string, subject: string, body: string) => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export function useStepForm<A extends object>({ steps, initial }: { steps: string[]; initial: A }) {
  const total = steps.length;
  const [step, setStep] = useState(1);
  const [a, setA] = useState<A>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState<"" | Via>("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [company, setCompany] = useState(""); // honeypot: real people never see or fill this
  const id = useRef("");
  const headRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // Move focus to the new step's heading (never on first load), and bring the form into view.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headRef.current?.focus({ preventScroll: true });
    const box = headRef.current?.closest("[data-enquiry]");
    if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step, done]);

  const set = (patch: Partial<A>) => {
    setA((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => {
      const keys = Object.keys(patch);
      if (!keys.some((k) => k in prev)) return prev;
      const next = { ...prev };
      keys.forEach((k) => delete next[k]);
      return next;
    });
  };

  const showErrors = (e: Errors) => {
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) document.getElementById(`f-${first}`)?.focus();
    return !first;
  };

  /** Go to a step (1-based). The progress follows: going back to 1 shows step 1. */
  const go = (n: number) => {
    setErrors({});
    setStep(Math.min(Math.max(n, 1), total));
  };
  /** Continue: runs the step's check first, and only moves on when it passes. */
  const next = (check?: () => Errors) => {
    if (check && !showErrors(check())) return;
    go(step + 1);
  };
  const back = () => go(step - 1);

  const submissionId = () => (id.current ||= newId());

  /** The main button: save to the CRM, then show the thank-you. */
  const send = async (check: () => Errors, lead: () => Lead) => {
    if (sending || !showErrors(check())) return;
    setSending(true);
    setFailed(false);
    const ok = await saveLead({ ...lead(), via: "send", company, submissionId: submissionId() });
    setSending(false);
    if (!ok) {
      setFailed(true);
      return;
    }
    setDone("send");
  };

  /** WhatsApp or email: save in the background, then open the app with the enquiry written in. */
  const sendVia = (via: "whatsapp" | "email", check: () => Errors, lead: () => Lead, href: string) => {
    if (!showErrors(check())) return;
    void saveLead({ ...lead(), via, company, submissionId: submissionId() });
    if (via === "whatsapp") window.open(href, "_blank", "noopener,noreferrer");
    else window.location.href = href;
    setDone(via);
  };

  /** Start again (from the thank-you screen). */
  const reset = () => {
    id.current = "";
    setA(initial);
    setErrors({});
    setFailed(false);
    setDone("");
    setStep(1);
  };

  return {
    steps,
    total,
    step,
    title: steps[step - 1],
    a,
    set,
    errors,
    go,
    next,
    back,
    headRef,
    done,
    sending,
    failed,
    send,
    sendVia,
    reset,
    honeypot: { value: company, onChange: (e: { target: { value: string } }) => setCompany(e.target.value) },
  };
}

/** Pick one / many helpers for tiles. */
export const toggleIn = (list: string[], v: string, only?: string) => {
  if (only && v === only) return list.includes(only) ? [] : [only];
  const rest = only ? list.filter((x) => x !== only) : list;
  return rest.includes(v) ? rest.filter((x) => x !== v) : [...rest, v];
};

/** The hidden bot trap. Real people never see it; screen readers skip it. */
export function Honeypot({ value, onChange }: { value: string; onChange: (e: { target: { value: string } }) => void }) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}>
      <label>
        Company
        <input tabIndex={-1} autoComplete="off" value={value} onChange={onChange} />
      </label>
    </div>
  );
}
