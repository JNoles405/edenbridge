// The main menu's own icons: gold line drawings that take the colour of the
// text around them. Pictures of things in the town stay renders and emoji.

const PATHS: Record<string, string> = {
  build: "M13.500 6.500 20 13l-2.500 2.500-6.500-6.500M15 5l-3.500-2L6 8.500l3 3L15 5ZM9.500 11 3.500 17a2 2 0 0 0 0 3 2 2 0 0 0 3 0l6-6",
  orders: "M8 4h10a2 2 0 0 1 2 2v2h-4M8 4a2 2 0 0 0-2 2v11M8 4a2 2 0 0 1 2 2M16 8v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1h9v1a2 2 0 0 0 2 2M9 9h4M9 12.500h4",
  notices: "M6 20V4M6 5c4-2.500 7 2.500 12 0v9c-5 2.500-8-2.500-12 0",
  research: "M12 6.500C10 5 7 4.500 3.500 4.500v13c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2v-13C17 4.500 14 5 12 6.500Zm0 0v13M6.500 8.500c1.200 0 2.200.2 3 .6M6.500 12c1.200 0 2.200.2 3 .6M17.500 8.500c-1.200 0-2.200.2-3 .6M17.500 12c-1.200 0-2.200.2-3 .6",
  trade: "M12 4v16M8 20h8M5 7h14M12 4.500 5 7l-2.500 6h5L5 7M19 7l-2.500 6h5L19 7M2.500 13a2.500 2.500 0 0 0 5 0M16.500 13a2.500 2.500 0 0 0 5 0",
  council: "M4 9h16L12 3.500 4 9ZM4 20h16M5.500 17h13M7 9v8M12 9v8M17 9v8",
  army: "M4 4l11 11M4 4h3l9.500 9.500M4 4v3l9.500 9.500M12.500 18l5.500-5.500M16 16l4 4M20 4 13 11M20 4h-3l-5 5M20 4v3l-5 5M8 13l-1.500 1.500M11.500 18 6 12.500M8 16l-4 4",
  map: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM15.500 8.500l-2 5-5 2 2-5 5-2Z",
  menu: "M4 7h16M4 12h16M4 17h16",
};

/** The icon for a menu entry, or what it had before when there is no drawing for it. */
export function Glyph({ id, fallback, size = 22 }: { id: string; fallback: string; size?: number }) {
  const d = PATHS[id === "more" ? "menu" : id];
  if (!d) return <>{fallback}</>;
  return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="text-amber-300"><path d={d} /></svg>;
}
