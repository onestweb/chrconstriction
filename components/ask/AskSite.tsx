"use client";

/* ==================================================================
   CHR Construction: the floating Ask + WhatsApp button and its chat.
   The words below are this company's. The look is in ask.css, the
   logic (shared by all the demo sites) in AskWidget.tsx.

   The WhatsApp number: waNumber is the company's own. For the demo,
   NEXT_PUBLIC_DEMO_PHONE (set at build time) replaces it everywhere.
   ================================================================== */
import AskWidget, { AskIcons, type AskConfig } from "./AskWidget";
import "./ask.css";

const config: AskConfig = {
  "id": "chr",
  "name": "CHR Construction",
  "short": "CHR",
  "assistant": "Ask CHR",
  "logo": "/ask/chr.png",
  "greet": "Hi! I'm the CHR Construction assistant. Ask me about civil works, building, renovations or outdoor projects.",
  "quick": [
    {
      "q": "What do you build?",
      "a": "Civil works like roads, potholes and concrete slabs, building and structural work, home renovations, and outdoor projects like braai areas, paving and pergolas, across the Free State since 2016."
    },
    {
      "q": "How does a job run?",
      "a": "First a consultation, then planning and a quotation, then construction and completion. The team confirms prices and dates after looking at the job."
    },
    {
      "q": "Get a quote",
      "a": null
    }
  ],
  "waNumber": "27798820668",
  "waHello": "Hi CHR Construction, I'm on your website and would like to chat.",
  launcher: () => (<>
      <svg className="ak-roof" viewBox="0 0 76 24" aria-hidden="true"><path d="M3 22 L36 3 L54 13 L54 6 L60 6 L60 16 L73 22" /></svg>
      <span className="ak-swap"><span className="ak-ai"><AskIcons.ai /> Ask CHR</span><span className="ak-wa"><AskIcons.wa /> WhatsApp us</span></span>
    </>),
};

export default function AskSite() {
  return <AskWidget config={config} />;
}
