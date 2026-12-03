import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useCatalogGroups } from "@/lib/service-catalog";

/**
 * A document character that slides out from the left every ten minutes and
 * suggests one service, then slides back.
 *
 * It works through the catalog in order rather than picking at random, so over
 * a long session every service gets its turn instead of the same two repeating.
 * The position is remembered for the session, so it carries on where it left
 * off across page navigations rather than restarting at the first service.
 *
 * Does not mount under `prefers-reduced-motion`.
 */

/**
 * The opening nudge appears a few seconds after arriving — timed to follow the
 * sidebar's 5s auto-collapse so it has the screen to itself — and leads with the
 * structure finder. After that the service suggestions repeat every five minutes.
 */
const FIRST_RUN_MS = 8 * 1000;
const REPEAT_MS = 5 * 60 * 1000;

/**
 * How long to wait before trying again when there was nothing to suggest —
 * usually the catalog request still being in flight. Short, because this is a
 * retry rather than the next scheduled appearance.
 */
const RETRY_MS = 4000;

const SLIDE_IN_MS = 900;
const HOLD_MS = 7000;
const SLIDE_OUT_MS = 700;

const CURSOR_KEY = "cc-nudge-cursor";
/** Set once the session's opening "find your structure" nudge has run. */
const FINDER_SHOWN_KEY = "cc-nudge-finder-shown";
/**
 * When the next appearance is due, as a timestamp.
 *
 * Without this the schedule restarted on every page load, so the ten-minute
 * repeat only ever fired for someone who sat on one page for ten unbroken
 * minutes — which is to say, almost nobody. Holding the due time in the session
 * means the clock keeps running as the visitor moves around the site.
 */
const DUE_KEY = "cc-nudge-due";

type Phase = "away" | "in" | "hold" | "out";

export function ServiceNudge() {
  const [phase, setPhase] = useState<Phase>("away");
  const [pick, setPick] = useState<
    { slug: string; title: string; days?: string | null; finder?: boolean } | null
  >(null);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { groups } = useCatalogGroups();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [entered, setEntered] = useState(false);

  /** Slide the chosen nudge in, hold, then out. */
  const present = useCallback(
    (picked: { slug: string; title: string; days?: string | null; finder?: boolean }) => {
      setPick(picked);
      setPhase("in");
      timers.current.push(setTimeout(() => setPhase("hold"), SLIDE_IN_MS));
      timers.current.push(setTimeout(() => setPhase("out"), SLIDE_IN_MS + HOLD_MS));
      timers.current.push(setTimeout(() => setPhase("away"), SLIDE_IN_MS + HOLD_MS + SLIDE_OUT_MS));
    },
    [],
  );

  const run = useCallback(() => {
    // The session's opening nudge points at the structure finder — the natural
    // first step for a founder who hasn't picked an entity type yet. Shown once,
    // and never while the finder is already on screen. It needs no catalog, so
    // it can appear even before the service list has loaded.
    let finderShown = true;
    try {
      finderShown = sessionStorage.getItem(FINDER_SHOWN_KEY) === "1";
    } catch {
      finderShown = false;
    }
    if (!finderShown && !pathname.startsWith("/structure-finder")) {
      try {
        sessionStorage.setItem(FINDER_SHOWN_KEY, "1");
      } catch {
        /* blocked storage: it may show again next session, which is harmless */
      }
      present({ slug: "structure-finder", title: "", finder: true });
      return true;
    }

    const all = groups.flatMap((g) => g.items).filter((m) => m.slug);
    // Catalog not here yet (or empty): report failure so the caller retries
    // soon instead of booking the next appearance five minutes out.
    if (all.length === 0) return false;

    // Walk the catalog in order, skipping the service already on screen.
    let cursor = 0;
    try {
      cursor = Number(sessionStorage.getItem(CURSOR_KEY) || "0") || 0;
    } catch {
      /* blocked storage: start from the top, which is still fine */
    }

    let chosen = null as (typeof all)[number] | null;
    for (let i = 0; i < all.length; i++) {
      const candidate = all[(cursor + i) % all.length];
      if (!pathname.startsWith(`/m/${candidate.slug}`)) {
        chosen = candidate;
        try {
          sessionStorage.setItem(CURSOR_KEY, String((cursor + i + 1) % all.length));
        } catch {
          /* ignore */
        }
        break;
      }
    }
    if (!chosen) return false;

    present({ slug: chosen.slug, title: chosen.title, days: chosen.timelineDays });
    return true;
  }, [groups, pathname, present]);

  /**
   * Kept in a ref so the scheduling effect below can depend on nothing.
   *
   * `run` changes identity on every navigation (it reads `pathname` to avoid
   * suggesting the service already on screen). With `run` in the effect's
   * dependencies, every navigation tore the schedule down and rebuilt it — and
   * the cleanup also cancelled the phase timers, so navigating while the nudge
   * was on screen left it stuck there.
   */
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  }, [run]);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    if (reduced) return;

    const readDue = () => {
      try {
        return Number(sessionStorage.getItem(DUE_KEY) || 0) || 0;
      } catch {
        return 0;
      }
    };
    const writeDue = (at: number) => {
      try {
        sessionStorage.setItem(DUE_KEY, String(at));
      } catch {
        /* blocked storage: the schedule just restarts on the next page */
      }
    };

    // First page of the session: book the opening appearance. Later pages pick
    // up whatever was already booked, so navigating does not reset the wait.
    let due = readDue();
    if (!due) {
      due = Date.now() + FIRST_RUN_MS;
      writeDue(due);
    }

    let scheduled: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const wait = Math.max(800, readDue() - Date.now());
      scheduled = setTimeout(() => {
        // Only book the next appearance if this one actually happened. The
        // previous version advanced the clock either way, so a catalog that
        // had not arrived by the time the first timer fired pushed the nudge
        // a full repeat interval into the future — which, on a fresh visit,
        // meant it never appeared at all.
        const shown = runRef.current();
        writeDue(Date.now() + (shown ? REPEAT_MS : RETRY_MS));
        schedule();
      }, wait);
    };
    schedule();

    return () => clearTimeout(scheduled);
  }, []);

  // Flip to the on-screen transform one frame after the panel mounts.
  useEffect(() => {
    if (phase !== "in") {
      setEntered(false);
      return;
    }
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [phase]);

  // Phase timers are cancelled only when the component truly goes away.
  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
    };
  }, []);

  if (phase === "away" || !pick) return null;

  // `entered` lags `phase` by a frame on purpose. The element is created at the
  // moment the phase becomes "in", and a node that mounts already at its final
  // transform has nothing to animate from — it simply appeared. Mounting
  // off-screen and flipping on the next frame is what makes it slide.
  const showing = (phase === "in" && entered) || phase === "hold";

  return (
    <div
      className="fixed bottom-6 left-0 z-40 hidden sm:block"
      style={{
        transform: showing ? "translate3d(0,0,0)" : "translate3d(-110%,0,0)",
        transition: `transform ${phase === "out" ? SLIDE_OUT_MS : SLIDE_IN_MS}ms cubic-bezier(0.22,1,0.36,1)`,
      }}
    >
      <button
        type="button"
        onClick={() =>
          pick.finder
            ? navigate({ to: "/structure-finder" })
            : navigate({ to: "/m/$slug", params: { slug: pick.slug } })
        }
        aria-label={
          pick.finder
            ? "Find the optimal legal structure for your business"
            : `Register for ${pick.title}`
        }
        className="flex cursor-pointer items-end gap-2.5 rounded-r-2xl border border-l-0 border-border bg-surface py-3 pl-3 pr-4 shadow-[0_18px_44px_-14px_oklch(0.25_0.09_262_/_0.45)] transition-colors hover:bg-muted/40"
      >
        <DocCharacter />
        <span className="text-left">
          {pick.finder ? (
            <>
              <span className="block text-[13px] font-semibold leading-snug">
                Not sure which structure fits?
              </span>
              <span className="mt-0.5 block text-[11.5px] text-muted-foreground">
                Find your optimal legal structure ·{" "}
                <span className="font-semibold text-primary">Take the 2-min quiz →</span>
              </span>
            </>
          ) : (
            <>
              <span className="block text-[13px] font-semibold leading-snug">
                Register for {pick.title}
              </span>
              <span className="mt-0.5 block text-[11.5px] text-muted-foreground">
                {pick.days ? `Usually ${pick.days} · ` : ""}
                <span className="font-semibold text-primary">Start now →</span>
              </span>
            </>
          )}
        </span>
      </button>
    </div>
  );
}

/**
 * A certificate with a face. Drawn rather than shipped as an image so it
 * recolours with the brand tokens and costs no extra request.
 */
function DocCharacter() {
  return (
    <svg width="46" height="54" viewBox="0 0 46 54" fill="none" aria-hidden className="shrink-0">
      <defs>
        <linearGradient id="doc-face" x1="6" y1="2" x2="40" y2="50" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#EDF1F8" />
        </linearGradient>
      </defs>

      {/* page with a folded corner */}
      <path
        d="M4 6a5 5 0 0 1 5-5h20l13 13v29a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V6Z"
        fill="url(#doc-face)" stroke="#C9D4E6" strokeWidth="2"
      />
      <path d="M29 1l13 13H31a2 2 0 0 1-2-2V1Z" fill="#DCE4F1" stroke="#C9D4E6" strokeWidth="2" strokeLinejoin="round" />

      {/* face */}
      <ellipse cx="17" cy="24" rx="2.4" ry="2.8" fill="#28313F" />
      <circle cx="17.8" cy="23" r="0.9" fill="white" />
      <ellipse cx="29" cy="24" rx="2.4" ry="2.8" fill="#28313F" />
      <circle cx="29.8" cy="23" r="0.9" fill="white" />
      <ellipse cx="12.5" cy="29" rx="3" ry="2" fill="#F8C9D6" opacity="0.8" />
      <ellipse cx="33.5" cy="29" rx="3" ry="2" fill="#F8C9D6" opacity="0.8" />
      <path d="M19 30c1.8 2 6.2 2 8 0" stroke="#28313F" strokeWidth="2" strokeLinecap="round" />

      {/* ruled lines + seal */}
      <path d="M11 39h13M11 44h9" stroke="#C9D4E6" strokeWidth="2" strokeLinecap="round" />
      <circle cx="33" cy="42" r="7" fill="var(--primary)" />
      <path d="M30 42.2l2.1 2.1 3.8-4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
