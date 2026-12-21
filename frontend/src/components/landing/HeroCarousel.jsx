import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart, useCartItem } from "@/lib/cart";
import { asset } from "@/lib/asset";
import { trackEvent } from "@/lib/analytics";
import { startCheckout } from "@/lib/checkout";
import { scrollToSection } from "@/lib/scrollToSection";
import { PRODUCTS } from "@/components/landing/ArsenalSection";

/**
 * Hero — a shoppable PRODUCT CAROUSEL (Up&Run style) that replaces the old
 * video-background + 3-D-gun hero. Each slide is a split layout: a rotated
 * neo-brutalist sticker badge + heavy headline + price + CTA on the left, and
 * the gun floating at a dynamic angle over a coloured burst on the right.
 *
 * Why this over the video:
 *   • Weight — three transparent WebP cutouts total ~0.18 MB vs the video's
 *     multi-MB payload (and no autoplay/decode fragility on mobile).
 *   • It's product-led and prerender-friendly (plain <img> + text), so react-snap
 *     captures real headlines for SEO and the LCP image paints immediately.
 *
 * Slides CROSSFADE (opacity), not a translateX track — a fade has no "rewind"
 * glitch when it loops from the last slide back to the first. Autoplay pauses on
 * hover/touch, when the tab is hidden, and under prefers-reduced-motion. Mobile
 * is swipeable; desktop gets edge arrows. The initial (active) slide renders in
 * its shown state so nothing can get "stuck" invisible.
 */

const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");

// Checkout gate — same flag the cart/PDP use; a gated build falls back to "View
// details" instead of a Buy Now that couldn't complete.
const CHECKOUT_LIVE = process.env.REACT_APP_CHECKOUT_LIVE !== "false";

/* Transparent cutout for a product image: mp5k.jpg -> /cutout/mp5k.webp */
const cutout = (img) =>
    asset("/assets/products/cutout/" + img.replace(/\.(jpg|jpeg|png)$/i, ".webp"));

/* Hero copy per product id. Kept here (not in the shared PRODUCTS data) so the
   per-slide voice lives in one place. The headline itself is just the model
   name (s.name) — this only holds the badge label and a short spec one-liner.
   No long dashes in copy. */
const COPY = {
    p0: {
        badge: "Bestseller",
        desc: "Drum-fed 300ml tank, soaks up to 10m.",
    },
    p1: {
        badge: "Crowd favourite",
        desc: "Auto-fire 300ml drum, built for backyard battles.",
    },
    p2: {
        badge: "Coming soon",
        desc: "Gel blaster. 18m range, 11 shots a second.",
    },
};

/* High-CTA upsell slide for the Build Your Squad bundle builder. Not a product
   (no single SKU or price) — it shows the two blasters together and routes down
   to the #squad-packs builder. Appended after the real products. */
const SQUAD_SLIDE = {
    id: "squad",
    type: "squad",
    name: "Squad",
    accent: "#F8290A",
    badge: "Extra 16% off",
    sub: "Bundle",
    lead: "Bigger squad,",
    emph: "bigger savings.",
    desc: "An EXTRA discount, stacked on top of our launch prices.",
    perks: ["Up to 16% EXTRA off", "Free shipping, no minimum"],
};

// Launched products only (coming-soon guns like Crimson are kept OUT of the
// hero), then the Squad bundle upsell. Reads MP5K, M416, Squad.
const PRODUCT_SLIDES = PRODUCTS.filter((p) => !p.comingSoon).map((p) => ({ ...p, ...(COPY[p.id] || {}) }));
const SLIDES = [...PRODUCT_SLIDES, SQUAD_SLIDE];
const COUNT = SLIDES.length;

/* ── Bottom marquee ── a second scrolling bar under the carousel leaning on
   "Made in India" plus the key specs. Reuses the global .marquee / .marquee-track
   mechanics (two identical reels, a seamless 0 -> -50% loop) and sits in a dark
   bar at 46s, distinct from the slower red marquee just above it (90s), so the
   two read as separate. It pauses on hover and respects reduced-motion (the track's
   animation is gated on it in index.css; the inline duration only overrides the
   speed). Durations are tuned to the current content width so both bars keep a
   constant scroll speed — re-tune them (speed = reel width / duration) if you
   change the item list or the text size. The Made in India and BIS lines are highlighted in brand yellow. */
const MARQUEE_ITEMS = [
    { t: "Proudly Made in India", hot: true },
    { t: "BIS certified", hot: true },
    { t: "10+ quality checks" },
    { t: "300ml drum-fed tank" },
    { t: "Up to 3-4 hrs play time" },
];
const MARQUEE_REEL = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

function MarqueeReel({ hidden }) {
    return (
        <div
            className="flex shrink-0 items-center whitespace-nowrap"
            aria-hidden={hidden ? "true" : undefined}
        >
            {MARQUEE_REEL.map((it, i) => (
                <span key={i} className="flex items-center">
                    <span
                        style={{ letterSpacing: "0.1em" }}
                        className={`px-6 font-instrument text-[15px] font-bold uppercase sm:text-[17px] ${
                            it.hot ? "text-[#F8F31A]" : "text-white"
                        }`}
                    >
                        {it.t}
                    </span>
                    <span aria-hidden="true" className="text-[12px] text-[#F8290A]">
                        ◆
                    </span>
                </span>
            ))}
        </div>
    );
}

/* Full-bleed dark bar at the very bottom of the hero (flush below the red one). */
function HeroMarquee() {
    return (
        <div className="marquee relative -mx-5 flex items-center overflow-hidden bg-[#1a1a1a] py-2.5 sm:-mx-8">
            <div className="marquee-track flex min-w-max" style={{ animationDuration: "46s" }}>
                <MarqueeReel />
                <MarqueeReel hidden />
            </div>
        </div>
    );
}

/* Red scrolling marquee — the messages that used to live in the TOP bar, now
   running just ABOVE the dark bar at the bottom of the hero. */
const TOP_MARQUEE_ITEMS = [
    "10% off your first order · UYPWELCOME10",
    "Up to 16% off bundles · SQUAD10 / SQUAD13 / SQUAD16",
    "Pay online and get an extra 5% off",
    "Buy 2, 4 or 6 to save more",
    "Free shipping across India",
];
const TOP_REEL = [...TOP_MARQUEE_ITEMS, ...TOP_MARQUEE_ITEMS];

/* Highlight the promo codes AND the prepaid offer phrase in brand yellow so they
   pop on the red bar. */
const TOP_CODES = ["UYPWELCOME10", "SQUAD10", "SQUAD13", "SQUAD16"];
const TOP_HILITE_PHRASES = ["extra 5% off"];
const TOP_CODE_SPLIT = /(UYPWELCOME10|SQUAD10|SQUAD13|SQUAD16|extra 5% off)/g;
const withCodes = (text) =>
    text.split(TOP_CODE_SPLIT).map((part, i) =>
        TOP_CODES.includes(part) || TOP_HILITE_PHRASES.includes(part) ? (
            <span key={i} className="text-[#F8F31A]">
                {part}
            </span>
        ) : (
            part
        ),
    );

function TopReel({ hidden }) {
    return (
        <div className="flex shrink-0 items-center whitespace-nowrap" aria-hidden={hidden ? "true" : undefined}>
            {TOP_REEL.map((t, i) => (
                <span key={i} className="flex items-center">
                    <span style={{ letterSpacing: "0.12em" }} className="px-5 font-instrument text-[14px] font-bold uppercase sm:text-[16px]">{withCodes(t)}</span>
                    <span className="text-[12px]" role="img" aria-label="water">💦</span>
                </span>
            ))}
        </div>
    );
}

function HeroTopMarquee() {
    return (
        <div className="marquee relative -mx-5 mt-6 flex items-center overflow-hidden border-t-2 border-[#1a1a1a] bg-[#F8290A] py-2.5 text-white sm:-mx-8">
            <div className="marquee-track flex min-w-max" style={{ animationDuration: "90s" }}>
                <TopReel />
                <TopReel hidden />
            </div>
        </div>
    );
}

/* ── Vibrant splash behind the gun ── an Up&Run-style colour burst in the slide
   accent: a bright radial core, a couple of soft offset blobs for an organic
   "cloud", two structure rings, and a spray of droplets (a few as brutal pops).
   Purely decorative; sits behind the gun image. */
const SPLASH_DROPS = [
    { x: 17, y: 16, s: 16, o: 0.85, pop: true },
    { x: 88, y: 34, s: 9, o: 0.65 },
    { x: 80, y: 82, s: 13, o: 0.6, pop: true },
    { x: 28, y: 86, s: 8, o: 0.5 },
    { x: 95, y: 63, s: 7, o: 0.5 },
];

function HeroSplash({ accent, drops = true }) {
    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {/* bright radial core */}
            <span
                className="absolute left-1/2 top-1/2 h-[94%] w-[98%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
                style={{ background: `radial-gradient(circle at 50% 45%, ${accent}73 0%, ${accent}2e 44%, transparent 68%)` }}
            />
            {/* soft offset blobs -> organic splash cloud */}
            <span
                className="absolute left-[30%] top-[33%] h-[44%] w-[44%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
                style={{ background: accent, opacity: 0.2 }}
            />
            <span
                className="absolute left-[73%] top-[66%] h-[40%] w-[40%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
                style={{ background: accent, opacity: 0.16 }}
            />
            {/* structure rings */}
            <span
                className="absolute left-1/2 top-1/2 h-[64%] w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed"
                style={{ borderColor: accent, opacity: 0.3 }}
            />
            <span
                className="absolute left-1/2 top-1/2 h-[86%] w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full border"
                style={{ borderColor: accent, opacity: 0.15 }}
            />
            {/* droplet spray (hidden on the squad slide — the two guns fill the
                space and the extra dots just read as clutter there) */}
            {drops && SPLASH_DROPS.map((d, i) => (
                <span
                    key={i}
                    className={`absolute rounded-full ${d.pop ? "brutal" : ""}`}
                    style={{
                        left: `${d.x}%`,
                        top: `${d.y}%`,
                        width: d.s,
                        height: d.s,
                        transform: "translate(-50%, -50%)",
                        background: accent,
                        opacity: d.o,
                    }}
                />
            ))}
        </div>
    );
}

export default function HeroCarousel({ heroRef }) {
    const { notifyAdded } = useCart();
    /* One counter per buyable gun (fixed order -> hooks are stable). The
       coming-soon Crimson has no cart path, so it isn't wired. */
    const mp5k = useCartItem("/product/mp5k");
    const m416 = useCartItem("/product/m416");
    const CART = { "/product/mp5k": mp5k, "/product/m416": m416 };

    const [active, setActive] = useState(0);
    const pausedRef = useRef(false);
    const touchX = useRef(null);

    /* Resolve reduced-motion once (SSR/prerender-safe). */
    const [reduce] = useState(
        () =>
            typeof window !== "undefined" &&
            typeof window.matchMedia === "function" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );

    const go = (i) => setActive(((i % COUNT) + COUNT) % COUNT);
    const next = () => go(active + 1);
    const prev = () => go(active - 1);

    /* Autoplay. Re-armed whenever `active` changes, so a manual jump still gets
       a full dwell before the next auto-advance. Paused on hover/touch and while
       the tab is hidden; disabled entirely under reduced-motion. */
    useEffect(() => {
        if (reduce) {
            return undefined;
        }
        const id = setInterval(() => {
            if (pausedRef.current || (typeof document !== "undefined" && document.hidden)) {
                return;
            }
            setActive((a) => (a + 1) % COUNT);
        }, 6000);
        return () => clearInterval(id);
    }, [active, reduce]);

    /* Swipe (mobile). A decisive horizontal drag flips to the next/prev slide. */
    const onTouchStart = (e) => {
        touchX.current = e.touches[0].clientX;
        pausedRef.current = true;
    };
    const onTouchEnd = (e) => {
        // Always resume autoplay once the finger lifts — otherwise a single tap
        // or scroll-start on the hero would pause the carousel forever.
        pausedRef.current = false;
        if (touchX.current == null) {
            return;
        }
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 44) {
            if (dx < 0) {
                next();
            } else {
                prev();
            }
        }
    };

    const addToCart = (slide) => {
        const item = CART[slide.link];
        if (!item) {
            return;
        }
        item.inc();
        trackEvent("hero_add_to_cart", { product: slide.name, price: slide.price });
        notifyAdded(slide.name);
    };

    // Buy Now — hand just this gun (qty 1) straight to Shopflo, skipping the cart.
    const [buying, setBuying] = useState(false);
    const buyNow = async (slide) => {
        if (buying || !slide.link) {
            return;
        }
        setBuying(true);
        try {
            trackEvent("hero_buy_now", { product: slide.name, price: slide.price });
            const res = await startCheckout({ [slide.link]: 1 });
            if (res && res.redirectUrl) {
                window.location.href = res.redirectUrl; // leaves the SPA for hosted checkout
            } else {
                setBuying(false);
            }
        } catch (e) {
            setBuying(false);
        }
    };
    // Reset the button if the shopper returns via browser back / bfcache.
    useEffect(() => {
        const reset = () => {
            setBuying(false);
        };
        window.addEventListener("pageshow", reset);
        return () => {
            window.removeEventListener("pageshow", reset);
        };
    }, []);

    const goSquad = (e) => {
        if (e) e.preventDefault();
        trackEvent("hero_build_squad", {});
        scrollToSection("#squad-packs");
    };

    // Clicking anywhere on a slide (except an actual button/link) opens that
    // product's details page; the squad slide jumps to the bundle builder.
    const navigate = useNavigate();
    const onSlideClick = (e, slide) => {
        if (e.target.closest("a, button")) return;
        if (slide.type === "squad") {
            scrollToSection("#squad-packs");
        } else if (slide.link) {
            navigate(slide.link);
        }
    };

    // On desktop the hero stops ~140px short of the fold (lg:min-h) so the two
    // marquees — pinned to the hero's bottom edge by the flex-1 column — lift up
    // and the top of the next section peeks through underneath. That "there's
    // more below" cue replaces the scroll icon. Mobile keeps the full-height hero.
    return (
        <section
            ref={heroRef}
            id="hero"
            className="relative flex min-h-[100svh] w-full flex-col overflow-hidden px-5 pt-28 sm:px-8 sm:pt-32 lg:min-h-[calc(100svh_-_140px)]"
            onPointerEnter={(e) => {
                // Pause on hover for a real mouse only. A touch can emit a
                // synthetic enter with no matching leave, which used to stick.
                if (e.pointerType === "mouse") {
                    pausedRef.current = true;
                }
            }}
            onPointerLeave={(e) => {
                if (e.pointerType === "mouse") {
                    pausedRef.current = false;
                }
            }}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            aria-roledescription="carousel"
            aria-label="Featured blasters"
        >
            <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col">
                {/* ── Slide viewport ── absolute, crossfading slides. It grows to
                       fill the column (flex-1) so the marquee below stays pinned
                       to the bottom of the first screen; the min-h is a floor that
                       keeps the tall mobile (stacked) slides from clipping. */}
                <div className="relative flex-1 min-h-[540px] sm:min-h-[400px]">
                    {SLIDES.map((s, i) => {
                        const show = i === active;
                        const accent = s.accent;
                        const isSquad = s.type === "squad";
                        const buyable = !s.comingSoon && !isSquad;
                        const pct =
                            s.mrp && s.price ? Math.round(((s.mrp - s.price) / s.mrp) * 100) : 0;
                        return (
                            <div
                                key={s.id}
                                onClick={(e) => onSlideClick(e, s)}
                                className={`absolute inset-0 flex cursor-pointer items-center ${show ? "z-10" : "z-0 pointer-events-none"}`}
                                aria-hidden={show ? undefined : "true"}
                            >
                                <div
                                    className={`grid w-full items-center gap-5 transition-all duration-[650ms] ease-[cubic-bezier(0.16,1,0.3,1)] sm:gap-8 lg:grid-cols-2 lg:gap-10 ${
                                        show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
                                    }`}
                                >
                                    {/* ── RIGHT (image first on mobile) ── */}
                                    <div className="relative order-1 flex items-center justify-center lg:order-2">
                                        <HeroSplash accent={accent} drops={!isSquad} />

                                        {isSquad ? (
                                            // Two blasters as a clean, parallel lineup = "squad".
                                            <div className="relative h-[186px] w-[min(74vw,320px)] lg:h-[450px] lg:w-[520px]">
                                                <img
                                                    src={cutout("mp5k.jpg")}
                                                    alt="MP5K water blaster"
                                                    draggable="false"
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="absolute left-1/2 top-0 w-[50%] -translate-x-1/2 -rotate-3 drop-shadow-[0_14px_20px_rgba(0,0,0,0.22)] lg:w-[70%]"
                                                />
                                                <img
                                                    src={cutout("m416.jpg")}
                                                    alt="M416 water blaster"
                                                    draggable="false"
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="absolute bottom-0 left-1/2 w-[50%] -translate-x-1/2 -rotate-3 drop-shadow-[0_14px_20px_rgba(0,0,0,0.22)] lg:w-[70%]"
                                                />
                                            </div>
                                        ) : (
                                            <img
                                                src={cutout(s.image)}
                                                alt={`${s.name} electric water gun blaster`}
                                                draggable="false"
                                                loading={i === 0 ? "eager" : "lazy"}
                                                fetchpriority={i === 0 ? "high" : "auto"}
                                                decoding="async"
                                                className="relative w-[min(78vw,400px)] -rotate-6 drop-shadow-[0_26px_34px_rgba(0,0,0,0.25)] lg:w-[520px] xl:w-[560px]"
                                            />
                                        )}
                                    </div>

                                    {/* ── LEFT (text) ── */}
                                    <div className="order-2 text-center lg:order-1 lg:text-left">
                                        <span
                                            className="brutal inline-block -rotate-2 rounded-full px-4 py-1.5 font-inter text-[10px] font-bold uppercase tracking-[0.18em] text-white sm:text-[11px]"
                                            style={{ background: accent }}
                                        >
                                            {s.badge} · {s.sub}
                                        </span>

                                        {/* Product slides lead with the model name only; the
                                            squad bundle slide keeps its two-line lead/emph. */}
                                        <h1 className="mt-4 font-instrument text-[clamp(34px,7vw,68px)] font-bold leading-[0.95] tracking-tight text-[#1a1a1a] sm:mt-5">
                                            {isSquad ? (
                                                <>
                                                    {s.lead}
                                                    <br />
                                                    <span style={{ color: accent }}>{s.emph}</span>
                                                </>
                                            ) : (
                                                <span style={{ color: accent }}>{s.name}</span>
                                            )}
                                        </h1>

                                        <p className="mx-auto mt-3.5 max-w-md font-inter text-[13.5px] leading-relaxed text-[#1a1a1a]/70 sm:text-[15px] lg:mx-0">
                                            {s.desc}
                                        </p>

                                        {/* perk chips (squad) — the EXTRA-discount chip is
                                            highlighted in brand yellow so it reads as a
                                            bonus on top of the launch price, not a replacement. */}
                                        {isSquad && (
                                            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                                                {s.perks.map((pk) => {
                                                    const hot = /extra/i.test(pk);
                                                    return (
                                                        <span
                                                            key={pk}
                                                            className={`rounded-full px-3 py-1 font-inter text-[11.5px] font-bold ${hot ? "border-2 border-[#1a1a1a]" : ""}`}
                                                            style={hot ? { background: "#F8F31A", color: "#1a1a1a" } : { background: `${accent}1f`, color: accent }}
                                                        >
                                                            {pk}
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {/* price (buyable only) */}
                                        {buyable && (
                                            <div className="mt-4 flex items-center justify-center gap-2.5 lg:justify-start">
                                                <span className="font-instrument text-[26px] leading-none text-[#1a1a1a]">
                                                    {inr(s.price)}
                                                </span>
                                                {s.mrp > s.price && (
                                                    <span className="font-inter text-[14px] text-[#1a1a1a]/40 line-through">
                                                        {inr(s.mrp)}
                                                    </span>
                                                )}
                                                {pct > 0 && (
                                                    <span
                                                        className="rounded-full px-2 py-0.5 font-inter text-[11px] font-bold"
                                                        style={{ background: `${accent}1f`, color: accent }}
                                                    >
                                                        Save {pct}%
                                                    </span>
                                                )}
                                            </div>
                                        )}

                                        {/* CTAs */}
                                        <div className="mt-6 flex items-center justify-center gap-5 sm:gap-7 lg:justify-start">
                                            {isSquad ? (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={goSquad}
                                                        className="brutal brutal-press inline-flex items-center gap-2 rounded-full px-6 py-3 font-inter text-[13px] font-bold uppercase tracking-[0.12em] text-white"
                                                        style={{ background: accent }}
                                                    >
                                                        Build your squad
                                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                                                            <path d="M5 12h14M13 5l7 7-7 7" />
                                                        </svg>
                                                    </button>
                                                </>
                                            ) : buyable ? (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => addToCart(s)}
                                                        className="brutal brutal-press inline-flex items-center gap-2 rounded-full px-6 py-3 font-inter text-[13px] font-bold uppercase tracking-[0.12em] text-white"
                                                        style={{ background: accent }}
                                                    >
                                                        Add to cart
                                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                                                            <path d="M5 12h14M13 5l7 7-7 7" />
                                                        </svg>
                                                    </button>
                                                    {CHECKOUT_LIVE ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => buyNow(s)}
                                                            disabled={buying}
                                                            className="brutal brutal-press inline-flex items-center gap-2 rounded-full bg-[#1a1a1a] px-6 py-3 font-inter text-[13px] font-bold uppercase tracking-[0.12em] text-white transition hover:brightness-150 disabled:cursor-not-allowed disabled:opacity-70"
                                                        >
                                                            {buying ? "…" : "Buy now"}
                                                            {!buying && (
                                                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                                                    <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
                                                                </svg>
                                                            )}
                                                        </button>
                                                    ) : (
                                                        <Link
                                                            to={s.link}
                                                            className="group inline-flex items-center gap-1.5 font-inter text-[12px] font-semibold uppercase tracking-[0.14em] text-[#1a1a1a]/75 transition hover:gap-2.5 hover:text-[#1a1a1a]"
                                                        >
                                                            View details
                                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                                                                <path d="M5 12h14M13 5l7 7-7 7" />
                                                            </svg>
                                                        </Link>
                                                    )}
                                                </>
                                            ) : (
                                                <>
                                                    <Link
                                                        to={s.link}
                                                        className="brutal brutal-press inline-flex items-center gap-2 rounded-full px-6 py-3 font-inter text-[13px] font-bold uppercase tracking-[0.12em] text-white"
                                                        style={{ background: accent }}
                                                    >
                                                        Notify me
                                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                                                            <path d="M4 4h16v12H5.2L4 18.5V4z" />
                                                        </svg>
                                                    </Link>
                                                    <Link
                                                        to={s.link}
                                                        className="group inline-flex items-center gap-1.5 font-inter text-[12px] font-semibold uppercase tracking-[0.14em] text-[#1a1a1a]/75 transition hover:gap-2.5 hover:text-[#1a1a1a]"
                                                    >
                                                        Sneak peek
                                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                                                            <path d="M5 12h14M13 5l7 7-7 7" />
                                                        </svg>
                                                    </Link>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* ── Dots ── */}
                <div className="mt-3 flex items-center justify-center gap-2.5">
                    {SLIDES.map((s, i) => (
                        <button
                            key={s.id}
                            type="button"
                            aria-label={`Show ${s.name}`}
                            aria-current={i === active ? "true" : undefined}
                            onClick={() => go(i)}
                            className={`h-2.5 rounded-full border-2 border-[#1a1a1a] transition-all ${
                                i === active ? "w-8" : "w-2.5 bg-white"
                            }`}
                            style={i === active ? { background: SLIDES[active].accent } : undefined}
                        />
                    ))}
                </div>
            </div>

            {/* ── Bottom marquees — the red bar (moved down from the old top bar)
                   sitting just above the slower dark "Made in India" bar. ── */}
            <HeroTopMarquee />
            <HeroMarquee />

            {/* ── Edge arrows ── pinned to the SECTION edges (desktop) so they sit
                   in the outer gutter, clear of the headline and the gun. */}
            <button
                type="button"
                aria-label="Previous blaster"
                onClick={prev}
                className="brutal absolute left-2 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-[#1a1a1a] transition hover:bg-[#1a1a1a] hover:text-white sm:left-4 sm:grid"
            >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                    <path d="M15 5l-7 7 7 7" />
                </svg>
            </button>
            <button
                type="button"
                aria-label="Next blaster"
                onClick={next}
                className="brutal absolute right-2 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-[#1a1a1a] transition hover:bg-[#1a1a1a] hover:text-white sm:right-4 sm:grid"
            >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                    <path d="M9 5l7 7-7 7" />
                </svg>
            </button>
        </section>
    );
}
