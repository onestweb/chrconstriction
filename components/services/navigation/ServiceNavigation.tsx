"use client";

/* ==================================================================
   02 SERVICE NAVIGATION  (/services)
   ------------------------------------------------------------------
   Where it sits and how it is used:

     import ServiceNavigation from "@/components/services/navigation/ServiceNavigation";
     <PageHero ... />
     <ServiceNavigation>
       <ServiceSection ... /> x4
     </ServiceNavigation>

   "Explore Our Services." with a row of four category buttons. The
   row then sticks just under the navbar while the four service
   sections scroll past (and slides to the very top when the navbar
   tucks away, like the Projects filters). The button of the section
   being scrolled past fills in, with a dot. Clicking glides to the
   section so it starts just under the row. On phones the row scrolls
   sideways and keeps the active button in view.

   Sections in this file:
     1. SECTION
   ================================================================== */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SERVICES } from "@/components/services/services";
import { getLenis } from "@/components/ui/motion/motion";
import { Icon } from "@/components/ui/pagehero/PageHero";
import SectionHeading, { Muted } from "@/components/ui/sectionheading/SectionHeading";

/* ==================================================================
   1. SECTION
   ================================================================== */

export default function ServiceNavigation({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<string | null>(null);
  const bar = useRef<HTMLElement | null>(null);
  const row = useRef<HTMLUListElement | null>(null);
  const gliding = useRef<string | null>(null);

  // The section being scrolled past: the last one whose top has crossed
  // a line a little below the sticky row.
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      if (gliding.current || !bar.current) return;
      const line = bar.current.getBoundingClientRect().bottom + window.innerHeight * 0.2;
      let current: string | null = null;
      for (const s of SERVICES) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) current = s.id;
      }
      const last = document.getElementById(SERVICES[SERVICES.length - 1].id);
      if (last && last.getBoundingClientRect().bottom < line) current = null;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Phones: keep the active button in view when the row scrolls sideways.
  useEffect(() => {
    const el = row.current;
    const chip = active ? el?.querySelector<HTMLElement>(`[data-chip="${active}"]`) : null;
    if (!el || !chip || el.scrollWidth <= el.clientWidth) return;
    el.scrollTo({ left: chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  // Glide so the section starts just under the sticky row. The button
  // lights up at once and stays lit while the page glides.
  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return false;
    // Where the section's content starts (its top padding is spacing only).
    const top = el.getBoundingClientRect().top + window.scrollY + parseFloat(getComputedStyle(el).paddingTop);
    const gap = (bar.current?.offsetHeight ?? 64) + 92 + 24;
    const y = Math.max(0, top - gap);
    setActive(id);
    gliding.current = id;
    const done = () => {
      gliding.current = null;
    };
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 1.1, force: true, onComplete: done });
    else {
      window.scrollTo({ top: y, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      window.setTimeout(done, 900);
    }
    history.replaceState(null, "", `#${id}`);
    return true;
  };

  return (
    <>
      <section id="explore" aria-labelledby="explore-heading" className="mx-auto max-w-360 scroll-mt-24 px-5 pt-24 sm:px-8 lg:px-12 lg:pt-32">
        <SectionHeading
          id="explore-heading"
          eyebrow="Services"
          title={
            <>
              Explore <Muted>our services.</Muted>
            </>
          }
          description="Four areas of work. Jump straight to the one your project needs, or read through them all."
          layout="split"
        />
      </section>

      {/* The bar sticks only while the service sections (children) scroll past. */}
      <div className="relative">
      <nav ref={bar} aria-label="Service categories" className="sticky-under-nav z-30 mt-10 px-3 sm:px-5">
        <ul ref={row} className="no-scrollbar mx-auto flex max-w-360 gap-2 overflow-x-auto rounded-full bg-white p-1.5 shadow-[0_8px_30px_-16px_rgb(23_25_30/0.35)] lg:grid lg:grid-cols-4">
          {SERVICES.map((s) => {
            const on = active === s.id;
            return (
              <li key={s.id} className="shrink-0">
                <a
                  data-chip={s.id}
                  href={`#${s.id}`}
                  aria-current={on ? "location" : undefined}
                  onClick={(e) => {
                    if (!go(s.id)) return;
                    e.preventDefault();
                    e.stopPropagation(); // Lenis's own anchor glide (offset -96) would override ours
                  }}
                  className={`relative flex h-12 items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-5 text-[15px] font-semibold transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                    on ? "bg-brand text-white" : "text-foreground hover:bg-background"
                  }`}
                >
                  {on && <span aria-hidden="true" className="size-2 rounded-full bg-accent" />}
                  <span className={`tabular-nums ${on ? "text-white/70" : "text-accent"}`}>{s.number}</span>
                  <Icon name={s.id} className="size-[18px]" />
                  {s.short}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      {children}
      </div>
    </>
  );
}
