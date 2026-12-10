"use client";

/* ==================================================================
   CONTACT (the final call to action, last on every page)
   ------------------------------------------------------------------
   Usage (each page passes its own words from the brief):

     import ContactCTA from "@/components/ui/contact/ContactCTA";
     <ContactCTA />                                   // home
     <ContactCTA title="Let's Build Something Together." ... />

   One rounded frame split in two, like the hero frames: on the left
   a navy panel with the heading, the phone number set large, WhatsApp
   and email; on the right a white enquiry form that asks what the
   brief needs (name, phone, optional email, type of project,
   location, description). On phones: heading, form, then the details.

   The form is ProjectSteps (three steps, the onest behaviour). Every
   way of sending saves the enquiry to the CRM first; see
   lib/enquiry.tsx. If the CRM can't be reached, the form says so and
   offers WhatsApp.

   Sections in this file:
     1. CONTENT
     2. SECTION
     3. WHATSAPP GLYPH
   ================================================================== */

import ProjectSteps from "@/components/ui/contact/ProjectSteps";
import { PhoneIcon } from "@/components/ui/navbar/Navbar";
import SectionHeading from "@/components/ui/sectionheading/SectionHeading";
import { SITE, whatsappHref } from "@/components/ui/site";

/* ==================================================================
   1. CONTENT
   ================================================================== */

const HEADING = {
  eyebrow: "Request a quote",
  title: "Have a Project in Mind?",
  text: "Whether you're planning a renovation, construction project or exterior improvement, get in touch with CHR Construction to discuss your requirements.",
  submit: "Request a Quote",
};

/* ==================================================================
   2. SECTION
   ================================================================== */

type Props = { eyebrow?: string; title?: string; text?: string; submit?: string };

export default function ContactCTA({ eyebrow = HEADING.eyebrow, title = HEADING.title, text = HEADING.text, submit = HEADING.submit }: Props) {
  return (
    <section id="contact" aria-labelledby="contact-heading" className="scroll-mt-24 px-3 pb-3 pt-24 sm:px-5 sm:pb-5 lg:pt-36">
      <div className="mx-auto grid max-w-360 overflow-hidden rounded-frame bg-white lg:grid-cols-12">
        {/* ---- Navy panel: heading and direct lines ---- */}
        <div className="relative bg-brand px-6 py-12 text-white sm:px-10 sm:py-14 lg:col-span-5 lg:px-12 lg:py-16">
          <SectionHeading id="contact-heading" eyebrow={eyebrow} title={title} description={text} tone="brand" />

          <div className="mt-10 hidden lg:block">
            <Direct />
          </div>
        </div>

        {/* ---- The form ---- */}
        <div className="px-6 py-10 sm:px-10 sm:py-12 lg:col-span-7 lg:px-14 lg:py-16">
          <ProjectSteps submitLabel={submit} />
        </div>

        <div className="bg-brand px-6 pb-12 pt-2 text-white sm:px-10 lg:hidden">
          <Direct />
        </div>
      </div>
    </section>
  );
}

/** Phone set large, WhatsApp and email: the quickest ways to reach CHR. */
function Direct() {
  return (
    <div>
      <p className="text-[15px] text-white/70">Prefer to talk? Call us directly</p>
      {SITE.phone.tel && (
        <a
          href={`tel:${SITE.phone.tel}`}
          className="mt-2 inline-flex items-center gap-3 rounded-md f-head text-[clamp(2rem,3.6vw,3rem)] font-semibold tabular-nums tracking-[-0.02em] text-white hover:text-white/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <PhoneIcon className="size-7 text-accent" />
          {SITE.phone.display}
        </a>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={whatsappHref()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#1f9e50] px-6 text-[16px] font-semibold text-white transition-colors hover:bg-[#188a44] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
        >
          <WhatsAppGlyph />
          WhatsApp us
        </a>
        {SITE.email && (
          <a
            href={`mailto:${SITE.email}`}
            className="inline-flex h-12 items-center rounded-full border border-white/35 px-6 text-[16px] font-semibold text-white transition-colors hover:bg-white hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
          >
            Email us
          </a>
        )}
      </div>
      {SITE.email && <p className="mt-4 break-all text-[15px] text-white/70">{SITE.email}</p>}
      <p className="mt-1 text-[15px] text-white/70">Based in the {SITE.region}</p>
    </div>
  );
}

function WhatsAppGlyph() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="size-5" fill="currentColor">
      <path d="M16.04 3C8.86 3 3.02 8.83 3.02 16c0 2.3.6 4.54 1.75 6.51L3 29l6.65-1.74A13.03 13.03 0 0 0 16.04 29C23.2 29 29.05 23.17 29.05 16S23.2 3 16.04 3Zm0 23.8c-2 0-3.95-.54-5.65-1.55l-.4-.24-3.95 1.03 1.05-3.84-.26-.4A10.76 10.76 0 0 1 5.2 16c0-5.97 4.86-10.82 10.84-10.82 5.97 0 10.83 4.85 10.83 10.82 0 5.96-4.86 10.8-10.83 10.8Zm5.94-8.1c-.33-.16-1.93-.95-2.23-1.06-.3-.11-.52-.16-.74.17-.21.32-.84 1.06-1.03 1.27-.19.22-.38.25-.7.08-.33-.16-1.38-.5-2.62-1.6-.97-.87-1.62-1.93-1.81-2.26-.19-.32-.02-.5.14-.66.15-.15.33-.38.49-.57.16-.19.22-.32.33-.54.1-.22.05-.4-.03-.57-.08-.16-.74-1.77-1.01-2.43-.27-.63-.54-.55-.74-.56h-.63c-.22 0-.57.08-.87.4-.3.33-1.14 1.12-1.14 2.72s1.17 3.15 1.33 3.37c.16.22 2.3 3.5 5.56 4.91.78.33 1.39.53 1.86.68.78.25 1.5.21 2.06.13.63-.09 1.93-.79 2.2-1.55.28-.76.28-1.41.2-1.55-.08-.13-.3-.21-.62-.38Z" />
    </svg>
  );
}
