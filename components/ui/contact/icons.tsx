/* ==================================================================
   ENQUIRY ICONS (simple line drawings for the step form's tiles)
   ------------------------------------------------------------------
     <Icon name="roof" className="size-6" />
   24 x 24, drawn with the current text colour, so each tile sets the
   colour. Decorative: always aria-hidden.
   ================================================================== */

const PATHS = {
  home: "M3 10.5 12 3l9 7.5M5 9v11h14V9M9.5 20v-6h5v6",
  building: "M4 21V5l8-3v19M12 8h8v13M7 7h2M7 11h2M7 15h2M15 12h2M15 16h2M2 21h20",
  road: "M8 3 5 21M16 3l3 18M12 4v3M12 10v3M12 16v3",
  hammer: "m14 6 4-3 3 3-3 4M14 6l-1.5 1.5L16.5 11.5 18 10M12.5 7.5 3 17l3 3 9.5-9.5",
  paint: "M4 4h13v5H4zM17 6.5h2.5V12H11v3M9.5 15h3v6h-3z",
  tiles: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
  fence: "M5 21V7l2-3 2 3v14M15 21V7l2-3 2 3v14M3 11h18M3 17h18",
  roof: "M2 12 12 4l10 8M5 10v10h14V10M10 20v-5h4v5",
  wall: "M3 5h18v14H3zM3 9.5h18M3 14.5h18M9 5v4.5M15 5v4.5M6 9.5v5M12 9.5v5M18 9.5v5M9 14.5V19M15 14.5V19",
  drop: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z",
  pipe: "M3 8h7a3 3 0 0 1 3 3v10M3 12h5a1 1 0 0 1 1 1v8M18 21v-3M14.5 18H21",
  flame: "M12 3c3 4 6 6.5 6 10.5a6 6 0 0 1-12 0C6 10 8.5 8 9 5c1.5 1.5 2 3 2 4.5C12.5 8 13 5.5 12 3Z",
  wrench: "M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4Z",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7Z",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1",
  panel: "M3 6h18l-2 10H5ZM9 6l-1 10M15 6l1 10M4 11h16M12 16v4M8 20h8",
  box: "M3 7.5 12 3l9 4.5v9L12 21l-9-4.5ZM3 7.5 12 12l9-4.5M12 12v9",
  cart: "M2 3h3l2.5 12h11L21 7H6.2M9 20a1 1 0 1 0 0-.01M18 20a1 1 0 1 0 0-.01",
  door: "M6 21V3h12v18M3 21h18M14.5 12.5v.5",
  cabinet: "M4 3h16v18H4zM4 12h16M12 3v18M9.5 7.5v1M14.5 7.5v1M9.5 15.5v1M14.5 15.5v1",
  stairs: "M3 21h5v-5h5v-5h5V6h3",
  ruler: "M3 17 17 3l4 4L7 21ZM7 13l2 2M10 10l2 2M13 7l2 2",
  layers: "m12 3 9 5-9 5-9-5ZM3 13l9 5 9-5M3 17.5l9 5 9-5",
  grid: "M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18",
  partition: "M4 3v18M20 3v18M4 7h16M4 21h16M12 7v14",
  shower: "M5 21V6a3 3 0 0 1 6 0M8 9h8a3 3 0 0 0-8 0M10 13v1M13 13v1M16 13v1M11 17v1M14 17v1",
  kitchen: "M3 10h18v11H3zM3 14h18M7 3v4M11 3v4M7 17h2M15 17h2",
  bath: "M3 12h18v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5ZM6 12V5a2 2 0 0 1 4 0M6 20l-1 2M18 20l1 2",
  pin: "M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12ZM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2",
  alarm: "M12 6a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM12 9.5V13l2 1.5M5 3 2 6M19 3l3 3",
  calendar: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
  coins: "M9 4c3.3 0 6 1.1 6 2.5S12.3 9 9 9 3 7.9 3 6.5 5.7 4 9 4ZM3 6.5v5C3 12.9 5.7 14 9 14s6-1.1 6-2.5M3 11.5v5C3 17.9 5.7 19 9 19c1.2 0 2.3-.2 3.2-.4M15 11.5c3.3 0 6 1.1 6 2.5s-2.7 2.5-6 2.5-6-1.1-6-2.5M21 14v4.5c0 1.4-2.7 2.5-6 2.5s-6-1.1-6-2.5V16",
  truck: "M2 6h12v10H2zM14 10h4l3 3v3h-7M6 19a2 2 0 1 0 0-.01M17 19a2 2 0 1 0 0-.01",
  store: "M3 9 5 3h14l2 6M3 9h18v12H3zM3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M10 21v-6h4v6",
  chat: "M4 4h16v12H8l-4 4Z",
  question: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.5",
  briefcase: "M3 7h18v13H3zM8 7V4h8v3M3 12h18",
  factory: "M2 21V10l6 4V10l6 4V6h8v15ZM6 17h2M11 17h2M16 17h2",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4-4",
  doc: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7.5M22 21v-1a6 6 0 0 0-4-5.6",
  check: "m5 12.5 4.5 4.5L19 7",
  plus: "M12 5v14M5 12h14",
  camera: "M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-6", strokeWidth = 1.7 }: { name: IconName; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={PATHS[name]} />
    </svg>
  );
}
