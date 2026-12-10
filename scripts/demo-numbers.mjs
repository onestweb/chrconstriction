/* ==================================================================
   Demo numbers: after a static build, every phone number of this
   company in out/ (Call buttons, WhatsApp links, the text on the
   page) becomes the demo number. The source code keeps the real
   numbers, so switching back is just building without this step.

     npm run build:demo        (build + swap, uses DEMO_PHONE below)
     node scripts/demo-numbers.mjs 27672993797
   ================================================================== */
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** This company's real numbers (national form, digits only). */
const REAL = ["0798820668"];
const DEMO = (process.argv[2] || process.env.NEXT_PUBLIC_DEMO_PHONE || "27672993797").replace(/\D/g, "");
const OUT = process.argv[3] || "out";

const nat = DEMO.startsWith("27") ? "0" + DEMO.slice(2) : DEMO; // 0672993797
const spaced = `${nat.slice(0, 3)} ${nat.slice(3, 6)} ${nat.slice(6)}`; // 067 299 3797
const intlSpaced = `+27 ${nat.slice(1, 3)} ${nat.slice(3, 6)} ${nat.slice(6)}`; // +27 67 299 3797

const RE = /(?<![\d\w])(\+27|27|\(0|0)([\s-]?)\(?(\d{2})\)?[\s-]?(\d{3,4})[\s-]?(\d{3,4})(\/\d)?(?![\d])/g;
let files = 0, hits = 0;

function swap(text) {
  return text.replace(RE, (m, pre) => {
    const d = m.replace(/\/\d$/, "").replace(/\D/g, "");
    const n = d.startsWith("27") ? "0" + d.slice(2) : d;
    if (!REAL.includes(n)) return m;
    hits++;
    const spacedIn = /[\s-]/.test(m);
    if (pre === "+27") return spacedIn ? intlSpaced : "+" + DEMO;
    if (pre === "27") return spacedIn ? intlSpaced.slice(1) : DEMO;
    return spacedIn ? spaced : nat;
  });
}


/* Numbers split into pieces by the page (e.g. <span>082</span><span>541</span><span>7447</span>). */
const SPLIT = /(?<![\d])(0\d{2})((?:<[^>]+>|\s|<!-- -->)+)(\d{3})((?:<[^>]+>|\s|<!-- -->)+)(\d{4})(?![\d])/g;
function swapSplit(text) {
  return text.replace(SPLIT, (m, a, s1, b, s2, c) => {
    if (!REAL.includes(a + b + c)) return m;
    hits++;
    return nat.slice(0, 3) + s1 + nat.slice(3, 6) + s2 + nat.slice(6);
  });
}

function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (!/\.(html|js|txt|json|xml|webmanifest|rsc)$/.test(f)) continue;
    const t = readFileSync(p, "utf8");
    const before = hits;
    const n = swap(swapSplit(t));
    if (hits !== before) { writeFileSync(p, n); files++; }
  }
}
walk(OUT);
console.log(`Demo number ${spaced}: ${hits} numbers swapped in ${files} files.`);
