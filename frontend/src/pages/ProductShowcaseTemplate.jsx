/**
 * ProductShowcaseTemplate
 * ─────────────────────────────────────────────────────────────────────────
 * Reusable full-page product showcase. Premium pass:
 *   • FOUC gate via drei `useProgress` → GSAP autoAlpha fade-in
 *   • Weighted easings on every scroll tween (expo / power4)
 *   • Dark radial stage + film-grain overlay
 *   • Suspense boundary owned by the page (Canvas mounts; assets stream in)
 */

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import LandingNav from "@/components/landing/LandingNav";
import SectionDots from "@/components/landing/SectionDots";
import Scene3DLoader from "@/components/showcase/Scene3DLoader";
import GenericGunScene from "@/components/scene/GenericGunScene";
import ParallaxBackground from "@/components/showcase/ParallaxBackground";
import ProductActions from "@/components/showcase/ProductActions";
import PriceTag from "@/components/PriceTag";
import NotifyMe from "@/components/showcase/NotifyMe";
import AlsoInArsenal from "@/components/showcase/AlsoInArsenal";
import { useGLTF } from "@react-three/drei";
import { asset } from "@/lib/asset";
import { isPrerendering } from "@/lib/isPrerendering";

const PRERENDER = isPrerendering();

/* All product models, for the deferred cross-sell preload below. The CURRENT
   page's model streams in via Suspense on mount; the OTHER models are preloaded
   only after a beat (see the effect in the component) so they don't compete
   with this page's first paint. */
const ALL_MODELS = [
    asset("/assets/watergun.glb"),
    asset("/assets/m416-watergun.glb"),
    asset("/assets/crimson-blaster.glb"),
];

gsap.registerPlugin(ScrollTrigger);

const DEFAULTS = {
    modelUrl:          asset("/assets/watergun.glb"),
    name:              "Up Your Play",
    code:              "UYP·001",
    category:          "Water Gun",
    tagline:           "Electric Water Gun",
    eyebrow:           "/// Up Your Play · 2026",
    accentColor:       "#ff5a1f",
    accentDeep:        "#d63f0a",
    specs: [
        { label: "RANGE",        value: "10-12m" },
        { label: "CAPACITY",     value: "500 Beads" },
        { label: "RATE OF FIRE", value: "8 r/s" },
        { label: "BATTERY",      value: "7.4V Li-Po" },
        { label: "WEIGHT",       value: "1.42 kg" },
        { label: "MODE",         value: "Semi · Burst · Auto" },
    ],
    specsTitle:        ["Built for", "The Backyard", "Battle."],
    specsDescription:  "Drum-fed, electric drive, full-auto rated.",
    version:           "v1.0.0 · UYP-001",
    unitLabel:         "7B-001 · In stock",
    homeLink:          "/",
};

export default function ProductShowcaseTemplate({ product: rawProduct }) {
    const product = { ...DEFAULTS, ...rawProduct };

    /* Formspree `source` label for the launch-notify signups, so this
       product's captures are distinguishable from the coming-soon teaser's
       ("coming-soon") in one shared form. e.g. "launch-crimson-blaster". */
    const notifySource =
        "launch-" + (product.name || "product").toLowerCase().replace(/[^a-z0-9]+/g, "-");

    /* Warm the OTHER product models after this page has painted, so cross-sell
       navigation stays snappy without slowing this page's first load. */
    useEffect(() => {
        const t = setTimeout(() => {
            ALL_MODELS.forEach((u) => {
                if (u !== product.modelUrl) useGLTF.preload(u);
            });
        }, 1500);
        return () => clearTimeout(t);
    }, [product.modelUrl]);

    const sectionRef        = useRef(null);
    const modelRef          = useRef(null);
    /* FOUC handled globally via body.loading + <BodyReveal /> in App.js */

    /* ── GSAP scroll timeline ───────────────────────────────────────── */
    useEffect(() => {
        let cancelled = false;
        let raf;
        let ctx;

        const setup = () => {
            if (cancelled) return;
            const group = modelRef.current;
            if (!group) { raf = requestAnimationFrame(setup); return; }
            buildTimeline(group);
        };
        raf = requestAnimationFrame(setup);

        function buildTimeline(group) {
            // Responsive fit. The gun is sized for desktop; on narrow/portrait
            // phones it overflowed both edges (and, pushed to the right at rest,
            // peeked past the specs panel). Shrink it to fit the viewport, and
            // on mobile keep it CENTRED at rest — the full-width opaque specs
            // panel covers it there, so there's no reason to slide it right.
            const aspect  = window.innerWidth / Math.max(1, window.innerHeight);
            // All three gun models normalise to the SAME 3.2-unit width, so at
            // the old 0.55 mobile floor a portrait phone rendered the gun almost
            // edge-to-edge (~98% of the visible width) and clipped the sides
            // (drum mag / stock). Drive the scale straight off the aspect with a
            // lower floor so portrait phones show the gun at ~82% width — full
            // gun, clear side margins — while wide desktops still cap at 1.0.
            const fit     = Math.min(1, Math.max(0.45, aspect));
            const settleX = window.innerWidth < 768 ? 0 : 1.55;

            // Park the gun low so a SUBTLE slice of it peeks up from the bottom
            // of the first screen (more intuitive — signals "there's a product
            // here, scroll to engage"), while staying BELOW the giant wordmark
            // so it never overlaps the gun name. Same size as before — this is a
            // pure lift, not a bigger gun. Tune PARK_Y to reveal more / less.
            const PARK_Y = -1.4;
            group.scale.setScalar(0.3 * fit);
            group.position.set(0, PARK_Y, 0);
            group.rotation.set(0, 0, 0);

            gsap.set("#specs-panel",   { opacity: 0, x: -24 });
            gsap.set("#hero-overlay",  { opacity: 1 });
            gsap.set("#hero-wordmark", { opacity: 1, y: 0, scale: 1 });
            gsap.set("#hero-subline",  { opacity: 1 });
            gsap.set("#hero-eyebrow",  { opacity: 1 });
            gsap.set("#scroll-hint",   { opacity: 1 });

            ctx = gsap.context(() => {
                /* Scrub timeline — per-tween easing still applies to its
                   own normalised window, giving each phase weight. */
                const tl = gsap.timeline({
                    scrollTrigger: {
                        trigger: sectionRef.current,
                        start:  "top top",
                        // Mobile is far more scroll-sensitive: ~1.1 viewport
                        // heights to run the whole demo (vs 2.2 on desktop), so
                        // reaching the product details takes a few swipes, not many.
                        end:    () => "+=" + Math.round(window.innerHeight * (window.innerWidth < 768 ? 1.1 : 2.2)),
                        pin:    true,
                        scrub:  1,
                        anticipatePin:    1,
                        invalidateOnRefresh: true,
                    },
                });

                /* Phase A — smooth zoom-in. power2.out spreads the growth
                   evenly across the scroll (expo.out front-loaded ~63% of the
                   motion into the first 10%, which popped). Hero text fades
                   out FAST and early so it's clear before the gun reaches
                   centre (text gone by ~0.09; gun hits full scale at 0.30). */
                tl.to(group.scale,    { x: fit, y: fit, z: fit, duration: 0.30, ease: "power2.out" }, 0)
                  .to(group.position, { y: 0,            duration: 0.30, ease: "power2.out" }, 0)
                  .to("#hero-eyebrow", { opacity: 0, y: -16, duration: 0.08, ease: "power2.in" }, 0)
                  .to("#hero-subline", { opacity: 0, y: -16, duration: 0.08, ease: "power2.in" }, 0)
                  .to("#hero-wordmark",
                    { opacity: 0, y: -120, scale: 0.86, duration: 0.09, ease: "power2.in" },
                    0);

                /* Keep the "Scroll to Engage" hint visible through the whole
                   demo (zoom, spin, settle) and only fade it out right before
                   the spec sheet slides in — so it's always clear there's more
                   to scroll. */
                tl.to("#scroll-hint", { opacity: 0, duration: 0.06, ease: "power2.in" }, 0.72);

                /* Phase C — 360° showcase spin. Starts at 0.26 (was 0.32) so it
                   kicks in the moment the gun looks full-size, overlapping the
                   tail of the zoom — no dead "keep scrolling but nothing moves"
                   gap between the zoom finishing and the spin starting. */
                tl.to(group.rotation,
                    { y: Math.PI * 2, duration: 0.44, ease: "power4.inOut" },
                    0.26);

                /* Phase D — settle (to the right on desktop; stays centred on
                   mobile, where the panel covers it). */
                tl.to(group.position,
                    { x: settleX, duration: 0.3, ease: "expo.inOut" }, 0.55)
                  .to(group.scale,
                    { x: 0.95 * fit, y: 0.95 * fit, z: 0.95 * fit, duration: 0.3, ease: "expo.inOut" }, 0.55);

                /* Phase E — specs panel snaps in */
                tl.to("#specs-panel",
                    { opacity: 1, x: 0, duration: 0.22, ease: "expo.out" },
                    0.78);

                /* Parallax shapes — kept linear; scroll-bound depth only */
                gsap.utils.toArray(".parallax-shape").forEach((el) => {
                    const depth = parseFloat(el.dataset.parallax || "0.4");
                    gsap.to(el, {
                        yPercent: -120 * depth,
                        xPercent: (Math.random() - 0.5) * 40 * depth,
                        rotate:   (Math.random() - 0.5) * 60 * depth,
                        ease:     "none",
                        scrollTrigger: {
                            trigger: sectionRef.current,
                            start:  "top top",
                            end:    () => "+=" + Math.round(window.innerHeight * (window.innerWidth < 768 ? 1.1 : 2.2)),
                            scrub:  1.4,
                        },
                    });
                });
            }, sectionRef);

            requestAnimationFrame(() => ScrollTrigger.refresh());
        }

        return () => {
            cancelled = true;
            if (raf) cancelAnimationFrame(raf);
            if (ctx) ctx.revert();
        };
    }, []);

    const cssVars = {
        "--accent":      product.accentColor,
        "--accent-deep": product.accentDeep,
    };

    return (
        <main
            className="relative w-full bg-[color:var(--bg)] text-[color:var(--ink)]"
            style={cssVars}
        >
            <div>
                {/* Branded loading overlay — tracks this product's GLB download
                    and fades out the moment the model is ready. */}
                <Scene3DLoader name={product.name} accent={product.accentColor} />

                {/* ── Global navbar ── */}
                <LandingNav />

                {/* Right-edge section dots (hidden over the showcase; appear at
                    the cross-sell + deploy sections). */}
                <SectionDots variant="product" />

                {/* ── Pinned scroll section ── */}
                <section
                    ref={sectionRef}
                    id="scroll-section"
                    className="relative w-full"
                    style={{ height: "100vh" }}
                >
                    <div className="relative h-screen w-full overflow-hidden">
                        <ParallaxBackground />

                        {/* 3-D canvas layer (skipped during prerender) */}
                        <div className="absolute inset-0 z-10">
                            {!PRERENDER && (
                                <GenericGunScene
                                    key={product.modelUrl}
                                    modelRef={modelRef}
                                    modelUrl={product.modelUrl}
                                    isFiring={false}
                                />
                            )}
                        </div>

                        {/* Hero overlay */}
                        <div
                            id="hero-overlay"
                            className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center text-center"
                        >
                            {/* Eyebrow + prominent CATEGORY badge. The category
                                (Water Gun / Gel Blaster) is the single most
                                useful "what is this" cue on the opening screen,
                                so it's a solid accent pill, not fine print. Both
                                live inside #hero-eyebrow so the existing timeline
                                fades them out together as the gun zooms in. */}
                            <div
                                id="hero-eyebrow"
                                className="mb-6 flex flex-col items-center gap-3"
                            >
                                <span
                                    className="font-mono-tactical text-xs font-bold uppercase tracking-[0.5em]"
                                    style={{ color: product.accentColor }}
                                >
                                    {product.eyebrow}
                                </span>
                                {product.category && (
                                    <span
                                        className="brutal wobble inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-inter text-[12px] font-bold uppercase tracking-[0.28em] text-white sm:text-[13px]"
                                        style={{ background: product.accentColor }}
                                    >
                                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-white/90" />
                                        {product.category}
                                    </span>
                                )}
                            </div>

                            <h1
                                id="hero-wordmark"
                                className="font-display select-none text-[clamp(72px,18vw,300px)] text-zinc-900"
                                style={{ lineHeight: 0.78 }}
                            >
                                {product.code.split("·").map((part, i, arr) => (
                                    <span key={i}>
                                        {/* Two-tone: the product name (first segment)
                                            in the brand accent, matches the homepage. */}
                                        <span style={i === 0 ? { color: product.accentColor } : undefined}>
                                            {part.trim()}
                                        </span>
                                        {i < arr.length - 1 && (
                                            <span
                                                className="inline-block translate-y-[0.08em]"
                                                style={{ color: product.accentColor }}
                                            >
                                                ·
                                            </span>
                                        )}
                                    </span>
                                ))}
                            </h1>

                            <div
                                id="hero-subline"
                                className="mt-4 flex items-center gap-4 font-mono-tactical text-xs uppercase tracking-[0.32em] text-zinc-700"
                            >
                                <span className="h-px w-12 bg-zinc-900/30" />
                                <span>{product.tagline}</span>
                                <span className="h-px w-12 bg-zinc-900/30" />
                            </div>

                            {product.comingSoon && (
                                <span
                                    className="mt-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-mono-tactical text-[11px] font-bold uppercase tracking-[0.3em] text-white"
                                    style={{ background: product.accentColor }}
                                >
                                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-white/90" />
                                    Coming Soon
                                </span>
                            )}

                            {/* Scroll cue — same left-edge vertical treatment as
                                the Arsenal (vertical label + capsule + bouncing
                                down-chevron), so the DOWN direction is
                                unmistakable and it never fights the centre
                                column. Anchored BELOW the wordmark block rather
                                than dead-centre: unlike the Arsenal (heading at
                                the top), the product hero's giant wordmark is
                                vertically centred and the longer codes span
                                nearly the full width on narrow phones. At ~66% it
                                clears the wordmark (ends ~60%) and the parked gun
                                (starts ~81%), and the gun only spans ~82% of the
                                width so this left gutter stays free at every
                                phase of the demo. */}
                            <div
                                id="scroll-hint"
                                className="pointer-events-none absolute left-3 top-[66%] flex -translate-y-1/2 flex-col items-center gap-2.5 sm:left-6"
                            >
                                <span className="font-mono-tactical text-[10px] font-semibold uppercase tracking-[0.3em] text-zinc-500 [writing-mode:vertical-rl]">
                                    Scroll
                                </span>
                                <div className="relative h-9 w-5 rounded-full border border-zinc-400/70">
                                    <div className="scroll-nub absolute left-1/2 top-1.5 h-1.5 w-1 -translate-x-1/2 rounded-full bg-zinc-700" />
                                </div>
                                <svg
                                    width="12" height="12" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeWidth="2"
                                    className="animate-bounce text-zinc-400"
                                >
                                    <path d="M6 9l6 6 6-6" />
                                </svg>
                            </div>
                        </div>

                        {/* Specs panel. On mobile, an opaque background covers
                            the 3D gun behind it so the gun shows during entry
                            but doesn't bleed through the spec rows once the
                            panel slides in. */}
                        <aside
                            id="specs-panel"
                            /* No overflow scroll — the rhythm is tuned to fit
                               one viewport, and the column is vertically centred
                               so it sits well on tall and short screens alike. */
                            className="pointer-events-auto absolute left-0 top-0 z-30 flex h-full w-full max-w-[440px] flex-col justify-center bg-[color:var(--bg)] px-6 pt-16 md:bg-transparent md:px-10 md:pt-20 lg:px-14"
                            /* Match GSAP's initial state declaratively so the
                               panel renders hidden from frame 1. */
                            style={{ opacity: 0, transform: "translateX(-24px)" }}
                        >
                            <div className="flex flex-col">
                                {/* EV-style positioning badge — leads with the
                                    "fully electric + automatic" claim before the
                                    field spec sheet, so the differentiator lands
                                    before the user reads numbers. */}
                                <span
                                    className="font-mono-tactical inline-flex items-center gap-2 self-start rounded-full border bg-opacity-10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em]"
                                    style={{
                                        borderColor: product.accentColor + "4d",
                                        backgroundColor: product.accentColor + "1a",
                                        color: product.accentColor,
                                    }}
                                >
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M13 2L4.5 13h6L11 22l8.5-11h-6L13 2z" />
                                    </svg>
                                    Fully Electric · Automatic
                                </span>

                                <span
                                    className="telemetry-label mt-4"
                                    style={{ color: product.accentColor, opacity: 1 }}
                                >
                                    /// Field Spec Sheet
                                </span>
                                <h2 className="font-display mt-3 text-3xl text-zinc-900 sm:text-4xl">
                                    {product.specsTitle[0]}
                                    <br />
                                    {product.specsTitle[1]}
                                    <br />
                                    <span style={{ color: product.accentColor }}>
                                        {product.specsTitle[2]}
                                    </span>
                                </h2>
                                <p className="mt-2 max-w-[34ch] text-sm leading-relaxed text-zinc-600">
                                    {product.specsDescription}
                                </p>

                                <ul className="mt-4 space-y-0">
                                    {product.specs.map((s) => (
                                        <li
                                            key={s.label}
                                            className="spec-row flex items-baseline justify-between py-2"
                                        >
                                            <span className="telemetry-label text-zinc-500">
                                                {s.label}
                                            </span>
                                            <span
                                                className="telemetry-value text-lg text-zinc-900"
                                                style={
                                                    product.comingSoon
                                                        ? { filter: "blur(6px)", userSelect: "none" }
                                                        : undefined
                                                }
                                            >
                                                {s.value}
                                            </span>
                                        </li>
                                    ))}
                                </ul>

                                {/* Pre-launch: specs are blurred as a teaser —
                                    this caption makes the blur read as
                                    intentional rather than a rendering glitch. */}
                                {product.comingSoon && (
                                    <p className="mt-1.5 font-mono-tactical text-[10px] font-bold uppercase tracking-[0.28em] text-zinc-400">
                                        Full specs revealed at launch
                                    </p>
                                )}

                                {/* Asterisk footnote — industry-standard
                                    disclaimer for the play-time claim, same
                                    pattern EVs use for range. Rendered only
                                    when at least one spec value contains *. */}
                                {product.specs.some((s) => /\*/.test(s.value)) && (
                                    <p className="mt-3 text-[10px] leading-snug text-zinc-400">
                                        *Up to 3-4 hrs under optimal conditions.
                                        Real-world play time varies with usage,
                                        temperature and refills.
                                    </p>
                                )}

                                {/* Price — bold sale price + struck MRP, right
                                    above the buy cluster (highest-intent spot). */}
                                {!product.comingSoon && (
                                    <PriceTag
                                        mrp={product.mrp}
                                        price={product.price}
                                        variant="light"
                                        size="lg"
                                        className="mt-5"
                                    />
                                )}

                                {/* Primary cluster. Launched products get Buy
                                    Now + Add to Cart at the point of highest
                                    intent (right after the spec sheet); a
                                    pre-launch product gets the Notify-me
                                    capture instead — no buy path exists yet. */}
                                <div className="mt-5">
                                    {product.comingSoon ? (
                                        <NotifyMe
                                            productName={product.name}
                                            source={notifySource}
                                            accent={product.accentColor}
                                        />
                                    ) : (
                                        <ProductActions
                                            product={product}
                                            accent={product.accentColor}
                                        />
                                    )}
                                </div>

                                <div className="mt-4">
                                    <div className="telemetry-label text-zinc-400">
                                        Unit · {product.unitLabel}
                                        {product.comingSoon && (
                                            <>
                                                {" · "}
                                                <span style={{ color: product.accentColor }}>
                                                    Coming soon
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Scroll cue on the details view — more below
                                    (rest of the Arsenal + deploy). In the content
                                    flow (below the unit line) so it never
                                    overlaps it. */}
                                <div className="pointer-events-none mt-5 flex items-center gap-1.5 text-zinc-400">
                                    <span className="font-mono-tactical text-[9px] uppercase tracking-[0.3em]">
                                        Scroll for more
                                    </span>
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="animate-bounce">
                                        <path d="M6 9l6 6 6-6" />
                                    </svg>
                                </div>
                            </div>
                        </aside>

                        <div className="pointer-events-none absolute bottom-6 right-8 z-30 hidden telemetry-label text-zinc-500 md:block">
                            Sec · 01 / 02 · Showcase
                        </div>
                    </div>
                </section>

                {/* Cross-sell — show the other two products */}
                <AlsoInArsenal currentLink={product.currentLink} />

                {/* ── Footer / CTA (dark) ── */}
                <section id="deploy" className="relative w-full bg-[color:var(--ink)] text-white">
                    <div className="mx-auto max-w-7xl px-6 py-24 md:px-12 md:py-32">
                        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
                            <div className="md:col-span-7">
                                <span
                                    className="telemetry-label"
                                    style={{ color: product.accentColor, opacity: 1 }}
                                >
                                    /// Deploy · 2026
                                </span>
                                <h2 className="font-display mt-5 text-5xl text-white sm:text-6xl">
                                    Ready for every
                                    <br />
                                    <span
                                        className="text-tactical-stroke"
                                        style={{ WebkitTextStrokeColor: "#fff" }}
                                    >
                                        sunlit
                                    </span>{" "}
                                    day.
                                </h2>
                                <p className="mt-6 max-w-md text-sm leading-relaxed text-zinc-400">
                                    {product.specsDescription} Built for Holi
                                    mornings, weekend pool runs, and every
                                    bright afternoon in between, the year round.
                                </p>
                            </div>

                            <div className="md:col-span-5 md:flex md:items-end md:pl-10">
                                {/* Closing CTAs — Buy Now + Add to Cart for
                                    launched products; Notify-me capture for a
                                    pre-launch one. Pricing block removed
                                    pre-launch; swap in a price row here once
                                    checkout ships. */}
                                <div className="w-full">
                                    {product.comingSoon ? (
                                        <NotifyMe
                                            productName={product.name}
                                            source={notifySource}
                                            accent={product.accentColor}
                                            variant="dark"
                                        />
                                    ) : (
                                        <ProductActions
                                            product={product}
                                            accent={product.accentColor}
                                            variant="dark"
                                        />
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="mt-20 flex items-center justify-between telemetry-label text-zinc-500">
                            <span>© 2026 Up Your Play</span>
                            <span>{product.version}</span>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}
