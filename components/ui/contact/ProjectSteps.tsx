"use client";

/* ==================================================================
   PROJECT STEPS (CHR's enquiry form, three steps)
   ------------------------------------------------------------------
     <ProjectSteps submitLabel="Request a Quote" />

   CHR's own look: navy numbered rail across the top, white tiles with
   a navy icon block, construction red for the main action.

     1 Project   one or more of CHR's four service areas (tiles), or
                 "Not sure yet"
     2 Site      where the work is (required) and when it should start
     3 Details   name, phone, email, description, consent

   Behaviour is lib/enquiry.tsx (the same as the onest form): tiles
   never jump ahead, Continue moves on, Back goes back and the rail
   follows. Every way of sending saves to the CRM first.
   ================================================================== */

import type { ReactNode } from "react";
import Button from "@/components/buttons/Button";
import { SITE } from "@/components/ui/site";
import { checkContact, Honeypot, joinLines, mailLink, toggleIn, useStepForm, waLink, type Errors } from "@/lib/enquiry";
import { Icon, type IconName } from "./icons";

/* ---------- content ---------- */

const NOT_SURE = "Not sure yet";
const PROJECTS: { label: string; hint: string; icon: IconName }[] = [
  { label: "Civil Construction", hint: "Roads, potholes, concrete, site work", icon: "road" },
  { label: "Building & Structural", hint: "New builds, foundations, steel", icon: "building" },
  { label: "Residential Renovations", hint: "Bathrooms, tiling, painting, roofs", icon: "home" },
  { label: "Outdoor & Exterior", hint: "Paving, fencing, braai areas, decks", icon: "fence" },
];
const TIMING = ["As soon as possible", "Within 3 months", "Just planning"];
const STEPS = ["Project", "Site", "Your details"];

type Answers = { projects: string[]; location: string; timing: string; name: string; phone: string; email: string; message: string; consent: boolean };
const START: Answers = { projects: [], location: "", timing: "", name: "", phone: "", email: "", message: "", consent: false };

function messageOf(a: Answers) {
  return joinLines([
    "Hello CHR Construction, I'd like a quote for a project.",
    "",
    `Project: ${a.projects.join(", ")}`,
    `Location: ${a.location}`,
    a.timing && `Start: ${a.timing}`,
    "",
    `Name: ${a.name}`,
    `Phone: ${a.phone}`,
    a.email && `Email: ${a.email}`,
    a.message && `\nAbout the project:\n${a.message}`,
  ]);
}

/* ---------- form ---------- */

export default function ProjectSteps({ submitLabel = "Request a Quote" }: { submitLabel?: string }) {
  const f = useStepForm({ steps: STEPS, initial: START });
  const { a, set, errors, step } = f;

  const check1 = (): Errors => (a.projects.length ? {} : { projects: "Choose at least one, or “Not sure yet”." });
  const check2 = (): Errors => (a.location.trim().length >= 2 ? {} : { location: "Please tell us the town or suburb." });
  const check3 = (): Errors => checkContact(a, true);
  const lead = () => ({
    name: a.name.trim(),
    phone: a.phone.trim(),
    email: a.email.trim() || undefined,
    town: a.location.trim(),
    services: a.projects,
    timing: a.timing || undefined,
    about: a.message.trim() || undefined,
    details: { consent: a.consent },
  });

  if (f.done) {
    return (
      <div data-enquiry role="status" className="flex h-full flex-col justify-center py-10">
        <span className="grid size-14 place-items-center rounded-full bg-brand text-white">
          <Icon name="check" className="size-7" strokeWidth={2.2} />
        </span>
        <h3 ref={f.headRef} tabIndex={-1} className="mt-6 f-head text-[clamp(1.8rem,3vw,2.6rem)] font-semibold leading-tight tracking-[-0.02em] outline-none">
          {f.done === "send" ? `Thank you, ${a.name.split(" ")[0]}. Your enquiry is in.` : `Your ${f.done === "whatsapp" ? "WhatsApp" : "email"} is ready to send.`}
        </h3>
        <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">
          {f.done === "send"
            ? `CHR Construction will be in touch about your ${a.projects[0] === NOT_SURE ? "project" : a.projects.join(" and ").toLowerCase()} project. If it's urgent, call ${SITE.phone.display}.`
            : `We saved your details too. Press send in ${f.done === "whatsapp" ? "WhatsApp" : "your email app"} and CHR Construction will reply.`}
        </p>
        <button type="button" onClick={f.reset} className="mt-6 self-start text-[15px] font-semibold text-brand underline underline-offset-4">
          Send another enquiry
        </button>
      </div>
    );
  }

  return (
    <div data-enquiry data-step={step} className="relative">
      {/* Numbered rail: always shows the step you're on */}
      <ol aria-hidden="true" className="mb-8 flex items-center gap-2">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const state = n < step ? "done" : n === step ? "now" : "next";
          return (
            <li key={label} data-state={state} className="flex flex-1 items-center gap-2 last:flex-none">
              <span
                className={`grid size-9 shrink-0 place-items-center rounded-full text-[14px] font-bold tabular-nums transition-colors duration-500 ${
                  state === "next" ? "bg-background text-muted ring-1 ring-border" : state === "now" ? "bg-accent text-white" : "bg-brand text-white"
                }`}
              >
                {state === "done" ? <Icon name="check" className="size-4" strokeWidth={2.6} /> : String(n).padStart(2, "0")}
              </span>
              <span className={`hidden text-[14px] font-semibold sm:block ${state === "next" ? "text-muted" : "text-foreground"}`}>{label}</span>
              {n < STEPS.length && <span className={`h-0.5 flex-1 rounded-full transition-colors duration-500 ${n < step ? "bg-brand" : "bg-border"}`} />}
            </li>
          );
        })}
      </ol>

      <div key={step} className="animate-[chr-step_.45s_cubic-bezier(0.32,0.72,0,1)]">
        <p className="text-[14px] font-semibold uppercase tracking-[0.12em] text-accent">
          Step {step} of {STEPS.length}
        </p>

        {/* ---------- 1: project ---------- */}
        {step === 1 && (
          <>
            <Heading f={f}>What are we building?</Heading>
            <p className="mt-2 text-[16px] text-muted">Pick one or more. You can change this later.</p>
            <div role="group" aria-label="Type of project" className="mt-6 grid gap-3 sm:grid-cols-2">
              {[...PROJECTS, { label: NOT_SURE, hint: "Tell us about it and we'll advise", icon: "question" as IconName }].map((p) => {
                const on = a.projects.includes(p.label);
                return (
                  <button
                    key={p.label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set({ projects: toggleIn(a.projects, p.label, NOT_SURE) })}
                    className={`relative flex min-h-24 items-start gap-4 rounded-2xl p-4 text-left transition-[background-color,box-shadow] duration-300 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                      on ? "bg-brand-light shadow-[inset_0_0_0_2px_var(--brand)]" : "bg-white shadow-[inset_0_0_0_1px_var(--border)] hover:shadow-[inset_0_0_0_1px_var(--border-strong)]"
                    } ${p.label === NOT_SURE ? "sm:col-span-2 sm:min-h-0" : ""}`}
                  >
                    <span className={`grid size-12 shrink-0 place-items-center rounded-xl transition-colors ${on ? "bg-brand text-white" : "bg-brand-light text-brand"}`}>
                      <Icon name={p.icon} />
                    </span>
                    <span className="pr-6">
                      <b className="block text-[17px] font-semibold leading-tight text-foreground">{p.label}</b>
                      <small className="mt-1 block text-[14.5px] leading-snug text-muted">{p.hint}</small>
                    </span>
                    <span aria-hidden="true" className={`absolute right-3 top-3 grid size-6 place-items-center rounded-full transition-all ${on ? "scale-100 bg-accent text-white" : "scale-75 opacity-0"}`}>
                      <Icon name="check" className="size-3.5" strokeWidth={3} />
                    </span>
                  </button>
                );
              })}
            </div>
            <ErrorLine id="projects" errors={errors} />
            <Foot f={f}>
              <span className="text-[15px] text-muted">{a.projects.length ? `${a.projects.length} selected` : "Nothing selected yet"}</span>
              <Button variant="secondary" size="lg" arrow onClick={() => f.next(check1)}>
                Continue
              </Button>
            </Foot>
          </>
        )}

        {/* ---------- 2: site ---------- */}
        {step === 2 && (
          <>
            <Heading f={f}>Where is the site?</Heading>
            <p className="mt-2 text-[16px] text-muted">CHR works across the {SITE.region}.</p>
            <div className="mt-6">
              <Label htmlFor="f-location" required>
                Project location
              </Label>
              <div className="relative">
                <Icon name="pin" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-brand" />
                <input
                  id="f-location"
                  autoComplete="address-level2"
                  placeholder="Town or suburb"
                  value={a.location}
                  onChange={(e) => set({ location: e.target.value })}
                  aria-invalid={!!errors.location}
                  aria-describedby={errors.location ? "e-location" : undefined}
                  className={`${INPUT} pl-12`}
                />
              </div>
              <ErrorLine id="location" errors={errors} />
            </div>
            <fieldset className="mt-7">
              <legend className="mb-3 text-[15px] font-semibold text-foreground">
                When would you like to start? <span className="font-normal text-muted">Optional</span>
              </legend>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {TIMING.map((t) => {
                  const on = a.timing === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set({ timing: on ? "" : t })}
                      className={`flex min-h-14 items-center gap-3 rounded-xl px-4 text-left text-[15.5px] font-semibold transition-colors ${
                        on ? "bg-brand text-white" : "bg-background text-foreground hover:bg-surface-hover"
                      }`}
                    >
                      <Icon name={t === TIMING[0] ? "alarm" : t === TIMING[1] ? "calendar" : "clock"} className="size-5 shrink-0" />
                      {t}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <Foot f={f}>
              <BackButton onClick={f.back} />
              <Button variant="secondary" size="lg" arrow onClick={() => f.next(check2)}>
                Continue
              </Button>
            </Foot>
          </>
        )}

        {/* ---------- 3: details + send ---------- */}
        {step === 3 && (
          <>
            <Heading f={f}>Where can we reach you?</Heading>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {[...a.projects, a.location, a.timing].filter(Boolean).map((c) => (
                <span key={c} className="rounded-full bg-brand-light px-3 py-1.5 text-[14px] font-semibold text-brand">
                  {c}
                </span>
              ))}
              <button type="button" onClick={() => f.go(1)} className="min-h-9 px-1 text-[14px] font-semibold text-accent underline underline-offset-4">
                Edit
              </button>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <TextField f={f} name="name" label="Full name" required autoComplete="name" />
              <TextField f={f} name="phone" label="Phone number" required type="tel" autoComplete="tel" inputMode="tel" />
              <TextField f={f} name="email" label="Email address" hint="Optional" type="email" autoComplete="email" className="sm:col-span-2" />
              <div className="sm:col-span-2">
                <Label htmlFor="f-message" hint="Optional">
                  Project description
                </Label>
                <textarea id="f-message" rows={4} placeholder="What would you like built, repaired or renovated?" value={a.message} onChange={(e) => set({ message: e.target.value })} className={`${INPUT} min-h-32 py-3`} />
              </div>
              <div className="sm:col-span-2">
                <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug text-muted">
                  <input id="f-consent" type="checkbox" checked={a.consent} onChange={(e) => set({ consent: e.target.checked })} aria-invalid={!!errors.consent} className="mt-0.5 size-5 shrink-0 accent-[#1e3173]" />
                  I agree that CHR Construction may contact me about this enquiry. My details are saved in CHR&apos;s enquiry system for that purpose.
                </label>
                <ErrorLine id="consent" errors={errors} />
              </div>
            </div>
            <Honeypot {...f.honeypot} />

            {f.failed && (
              <div role="alert" className="mt-5 rounded-2xl bg-accent-light p-4 text-[15px] leading-relaxed text-foreground">
                We couldn&apos;t save your enquiry just now (it may be your connection). Please try again, or send it on WhatsApp below: it opens with everything already written in.
              </div>
            )}

            <Foot f={f}>
              <BackButton onClick={f.back} />
              <div className="flex flex-col items-stretch gap-3 sm:items-end">
                <Button size="lg" arrow disabled={f.sending} aria-busy={f.sending} onClick={() => f.send(check3, lead)}>
                  {f.sending ? "Sending…" : f.failed ? "Try again" : submitLabel}
                </Button>
                <button
                  type="button"
                  onClick={() => f.sendVia("whatsapp", check3, lead, waLink(SITE.whatsapp.number, messageOf(a)))}
                  className="inline-flex min-h-11 items-center justify-center gap-2 text-[15px] font-semibold text-foreground hover:text-brand"
                >
                  <span className="size-2.5 rounded-full bg-[#1f9e50]" aria-hidden="true" /> Or send it on WhatsApp
                </button>
                {SITE.email && (
                  <button
                    type="button"
                    onClick={() => f.sendVia("email", check3, lead, mailLink(SITE.email, `Quote request from ${a.name.trim()}`, messageOf(a)))}
                    className="min-h-10 text-[14.5px] text-muted underline underline-offset-4 hover:text-foreground"
                  >
                    Prefer email?
                  </button>
                )}
              </div>
            </Foot>
          </>
        )}
      </div>
      <style>{`@keyframes chr-step{from{opacity:0;transform:translateY(10px)}}@media (prefers-reduced-motion:reduce){[class*="chr-step"]{animation:none!important}}`}</style>
    </div>
  );
}

/* ---------- parts ---------- */

type F = ReturnType<typeof useStepForm<Answers>>;

const INPUT =
  "block min-h-12 w-full rounded-xl border border-border bg-background px-4 text-[16px] text-foreground transition-colors placeholder:text-muted/70 hover:border-border-strong focus:border-brand focus:bg-white focus:outline-2 focus:outline-offset-0 focus:outline-brand/25 aria-[invalid=true]:border-accent";

function Heading({ f, children }: { f: F; children: ReactNode }) {
  return (
    <h3 ref={f.headRef} tabIndex={-1} className="mt-2 f-head text-[clamp(1.7rem,2.8vw,2.4rem)] font-semibold leading-tight tracking-[-0.02em] text-foreground outline-none">
      <span className="sr-only">
        Step {f.step} of {f.total}:{" "}
      </span>
      {children}
    </h3>
  );
}

function Foot({ children }: { f: F; children: ReactNode }) {
  return <div className="mt-8 flex flex-col-reverse gap-4 border-t border-border pt-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">{children}</div>;
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex min-h-12 items-center gap-2 rounded-full px-2 text-[16px] font-semibold text-muted hover:text-foreground">
      <span aria-hidden="true">&larr;</span> Back
    </button>
  );
}

function Label({ htmlFor, required, hint, children }: { htmlFor: string; required?: boolean; hint?: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 flex items-baseline justify-between gap-2 text-[15px] font-semibold text-foreground">
      <span>
        {children}
        {required && <span className="text-accent"> *</span>}
      </span>
      {hint && <span className="text-[14px] font-normal text-muted">{hint}</span>}
    </label>
  );
}

function ErrorLine({ id, errors }: { id: string; errors: Errors }) {
  if (!errors[id]) return null;
  return (
    <p id={`e-${id}`} role="alert" className="mt-2 text-[14.5px] font-semibold text-accent">
      {errors[id]}
    </p>
  );
}

function TextField({
  f,
  name,
  label,
  required,
  hint,
  className = "",
  ...input
}: { f: F; name: "name" | "phone" | "email"; label: string; required?: boolean; hint?: string; className?: string } & Pick<React.ComponentProps<"input">, "type" | "autoComplete" | "inputMode">) {
  const err = f.errors[name];
  return (
    <div className={className}>
      <Label htmlFor={`f-${name}`} required={required} hint={hint}>
        {label}
      </Label>
      <input id={`f-${name}`} value={f.a[name]} onChange={(e) => f.set({ [name]: e.target.value } as Partial<Answers>)} aria-invalid={!!err} aria-describedby={err ? `e-${name}` : undefined} className={INPUT} {...input} />
      <ErrorLine id={name} errors={f.errors} />
    </div>
  );
}
