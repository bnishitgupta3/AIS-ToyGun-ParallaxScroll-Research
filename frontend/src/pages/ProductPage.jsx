import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, Navigate, useParams, useNavigate } from "react-router-dom";
import LandingNav from "@/components/landing/LandingNav";
import LandingFooter from "@/components/landing/LandingFooter";
import SectionDots from "@/components/landing/SectionDots";
import NotifyMe from "@/components/showcase/NotifyMe";
import { useCart, useCartItem, colourKey } from "@/lib/cart";
import { PRODUCTS } from "@/components/landing/ArsenalSection";
import { PRODUCT_DETAILS } from "@/lib/productDetails";
import { asset } from "@/lib/asset";
import { trackEvent } from "@/lib/analytics";
import { getReviewSummary, getReviews } from "@/lib/reviews";
import { startCheckout } from "@/lib/checkout";

/* ── Conventional D2C product page (PDP) ──
   Gallery + buy box up top, then highlights, full specs, what's in the box,
   reviews, FAQ and a "complete your squad" cross-sell. Data-driven from the
   shared PRODUCTS catalogue + PRODUCT_DETAILS copy, so all three products get
   the same page. The cinematic 3-D page lives on at /product/<slug>/3d and is
   reachable from the "Experience in 3D" link in the buy box.

   SHOPIFY-READY: add-to-cart goes through the same cart context the rest of the
   site uses (useCartItem), so when checkout moves to the Storefront API this
   page needs no change. */

const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
const productImg = (f) => asset("/assets/products/" + f);
// A gallery entry can be a photo or an .mp4 clip; detect the clip by extension.
const isVideo = (s) => /\.(mp4|webm)(\?|$)/i.test(String(s));
const launchSource = (name) =>
    "launch-" + (name || "product").toLowerCase().replace(/[^a-z0-9]+/g, "-");

// Checkout gate — same flag the cart uses; hides Buy Now on a gated prod build.
const CHECKOUT_LIVE = process.env.REACT_APP_CHECKOUT_LIVE !== "false";

/* "Buy more, save more" packs on the PDP. The discount % mirror the Build Your
   Squad tiers (2 -> 10%, 4 -> 13%, 6 -> 16%). A pack of 2+ is sent to checkout as
   a single-product BUNDLE, which the Worker prices with the matching SQUAD code;
   Pack of 1 is a plain unit. */
const PACK_TIERS = [
    { qty: 1, pct: 0, label: "Buy 1" },
    { qty: 2, pct: 10, label: "Buy 2" },
    { qty: 4, pct: 13, label: "Buy 4", popular: true },
    { qty: 6, pct: 16, label: "Buy 6" },
];

function HiIcon({ name }) {
    const common = {
        width: 22, height: 22, viewBox: "0 0 24 24", fill: "none",
        stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round",
    };
    switch (name) {
        case "bolt":    return <svg {...common}><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" /></svg>;
        case "drum":    return <svg {...common}><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6" /></svg>;
        case "target":  return <svg {...common}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></svg>;
        case "battery": return <svg {...common}><rect x="2" y="8" width="16" height="8" rx="2" /><path d="M22 11v2" /></svg>;
        default:        return null;
    }
}

function Stars({ accent = "#1a1a1a", filled = 0 }) {
    return (
        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
                <svg key={i} width="16" height="16" viewBox="0 0 24 24" fill={i < filled ? accent : "none"} stroke={accent} strokeWidth="1.6">
                    <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.8 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" />
                </svg>
            ))}
        </span>
    );
}

/* Product header — eyebrow badge + title + tagline. Shown ABOVE the gallery on
   mobile (title-first, the standard D2C PDP order) and inside the buy box on
   desktop (right column). */
function ProductHeader({ product, className = "" }) {
    return (
        <div className={className}>
            <nav className="font-inter text-[12px] font-medium text-[#1a1a1a]/45">
                <Link to="/" className="transition hover:text-[#1a1a1a]">Home</Link>
                <span className="px-1.5">/</span>
                <Link to="/" state={{ scrollTo: "#arsenal" }} className="transition hover:text-[#1a1a1a]">Arsenal</Link>
                <span className="px-1.5">/</span>
                <span className="text-[#1a1a1a]/70">{product.name}</span>
            </nav>
            <span
                className="brutal mt-3 inline-block rounded-full px-3 py-1 font-inter text-[10px] font-bold uppercase tracking-[0.22em] text-white"
                style={{ background: product.accent }}
            >
                {product.sub}
            </span>
            <h1 className="font-instrument mt-2.5 text-[clamp(32px,7vw,60px)] leading-[0.92] text-[#1a1a1a]">
                {product.name}
            </h1>
            <p className="mt-1.5 font-inter text-[12px] font-medium uppercase tracking-[0.14em] text-[#1a1a1a]/50">
                {product.tagline}
            </p>
        </div>
    );
}

/* Buy box: price, specs, add-to-cart + buy-now (or notify for a pre-launch gun). */
function BuyBox({ product, details, colors, colorIdx, onPickColor }) {
    const accent = product.accent;
    const { notifyAdded, setQty } = useCart();
    // Colour-aware cart key/name: Smoke/default keeps the base key (so the black
    // line + checkout are unchanged); another colour is a distinct line that maps
    // to its own Shopify variant.
    const cColor = colors ? colors[colorIdx] : null;
    const cartKey = colourKey(product.link, cColor && cColor.id);
    const cartName = cColor && cColor.id !== "smoke" ? `${product.name} · ${cColor.name}` : product.name;
    const { qty } = useCartItem(cartKey);
    const navigate = useNavigate();
    const pct = product.mrp && product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;
    // Play-time USP — surfaced as a subtle pill near the price + an accent spec.
    const play = product.stats.find((s) => /play/i.test(s.label));
    const playTime = play ? play.value.replace(/\*/g, "") : null;

    // "Buy more, save more" pack selector. 2/4/6 reuse the Build Your Squad
    // engine: a single-product bundle the Worker prices with the SQUAD tier.
    const [selectedTier, setSelectedTier] = useState(0);
    const packPrice = (q, p) => Math.round(product.price * q * (1 - p / 100));

    // Add the pack as plain product QUANTITY — the cart consolidates it into one
    // line and applies the squad discount dynamically from the TOTAL count (no
    // separate bundle line). Picking a bigger pack simply adds more units.
    const addTier = () => {
        const t = PACK_TIERS[selectedTier];
        setQty(cartKey, (qty || 0) + t.qty);
        trackEvent("add_to_cart", {
            currency: "INR",
            value: packPrice(t.qty, t.pct),
            items: [{ item_id: cartKey, item_name: cartName, quantity: t.qty }],
        });
        notifyAdded(cartName, t.qty);
    };

    const goSquad = () => navigate("/", { state: { scrollTo: "#squad-packs" } });

    // Buy it now — hand the selected pack straight to Shopflo (skips the cart).
    const [buying, setBuying] = useState(false);
    const [buyError, setBuyError] = useState("");
    const buyTier = async () => {
        if (buying) return;
        const t = PACK_TIERS[selectedTier];
        setBuyError("");
        setBuying(true);
        try {
            trackEvent("begin_checkout", {
                currency: "INR",
                value: packPrice(t.qty, t.pct),
                items: [{ item_id: cartKey, item_name: cartName, quantity: t.qty }],
            });
            const res = await startCheckout({ [cartKey]: t.qty });
            if (res && res.redirectUrl) {
                window.location.href = res.redirectUrl; // leaves the SPA for hosted checkout
            } else {
                setBuying(false); // provider opened its own checkout
            }
        } catch (e) {
            setBuyError(e.message || "Could not start checkout. Please try again.");
            setBuying(false);
        }
    };
    // Reset if the shopper returns via browser back / bfcache after the redirect.
    useEffect(() => {
        const reset = () => {
            setBuying(false);
            setBuyError("");
        };
        window.addEventListener("pageshow", reset);
        return () => {
            window.removeEventListener("pageshow", reset);
        };
    }, []);

    return (
        <div className="lg:pt-2">
            {/* Title sits above the gallery on mobile; shows here on desktop. */}
            <ProductHeader product={product} className="hidden lg:block" />

            {/* rating — real reviews when present, else "be the first" */}
            {(() => {
                const rv = getReviewSummary(product.link);
                return (
                    <a href="#reviews" className="mt-3 inline-flex items-center gap-2 font-inter text-[12px] text-[#1a1a1a]/55 transition hover:text-[#1a1a1a]">
                        <Stars accent={accent} filled={Math.round(rv.avg)} />
                        {rv.count > 0 ? `${rv.avg} (${rv.count} review${rv.count === 1 ? "" : "s"})` : "Be the first to review"}
                    </a>
                );
            })()}

            {/* price / coming soon */}
            {product.comingSoon ? (
                <div className="mt-5">
                    <span className="font-instrument text-[26px] text-[#1a1a1a]">Launching soon</span>
                    <p className="mt-1 font-inter text-[13px] text-[#1a1a1a]/55">Join the waitlist and we will email you the moment it drops.</p>
                </div>
            ) : (
                <div className="mt-4 flex items-end gap-3">
                    <span className="font-instrument text-[36px] leading-none text-[#1a1a1a]">{inr(product.price)}</span>
                    {product.mrp > product.price && (
                        <span className="pb-1 font-inter text-[16px] text-[#1a1a1a]/40 line-through">{inr(product.mrp)}</span>
                    )}
                    {pct > 0 && (
                        <span className="mb-1 rounded-full px-2.5 py-1 font-inter text-[12px] font-bold" style={{ background: `${accent}1f`, color: accent }}>
                            {pct}% off
                        </span>
                    )}
                </div>
            )}

            {/* USP — play time kept subtly in the customer's eye near the price. */}
            {playTime && !product.comingSoon && (
                <div
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-inter text-[12px] font-semibold"
                    style={{ background: `${accent}14`, color: accent }}
                >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" /></svg>
                    Up to {playTime} play time per charge
                </div>
            )}

            {/* Colourways — swatch options for this product. */}
            {colors && (
                <div className="mt-5">
                    <span className="font-inter text-[12px] font-medium text-[#1a1a1a]/55">
                        Colour: <span className="font-semibold text-[#1a1a1a]/80">{colors[colorIdx].name}</span>
                    </span>
                    <div className="mt-2 flex items-center gap-2.5">
                        {colors.map((c, i) => (
                            <button
                                key={c.id}
                                type="button"
                                aria-label={`Colour: ${c.name}`}
                                aria-pressed={i === colorIdx}
                                title={c.name}
                                onClick={() => onPickColor(i)}
                                className="h-7 w-7 rounded-full transition-transform hover:scale-110"
                                style={{
                                    background: c.hex,
                                    boxShadow: i === colorIdx
                                        ? `0 0 0 2px #fff, 0 0 0 4px ${accent}`
                                        : "0 0 0 1px rgba(0,0,0,0.2)",
                                }}
                            />
                        ))}
                    </div>
                </div>
            )}

            <p className="mt-4 max-w-lg font-inter text-[14.5px] leading-relaxed text-[#1a1a1a]/70">
                {details.overview}
            </p>

            {/* key specs — one compact row so more fits above the fold */}
            <div className="mt-5 grid grid-cols-4 gap-2">
                {product.stats.slice(0, 4).map((s) => (
                    <div key={s.label} className="rounded-xl border border-black/10 bg-white px-1.5 py-2 text-center">
                        <div
                            className="font-instrument text-[15px] leading-none sm:text-[18px]"
                            style={{
                                color: /play/i.test(s.label) ? accent : "#1a1a1a",
                                ...(product.comingSoon ? { filter: "blur(4px)" } : {}),
                            }}
                        >
                            {s.value}
                        </div>
                        <div className="mt-1 font-inter text-[8px] font-semibold uppercase tracking-[0.1em] text-[#1a1a1a]/45">{s.label}</div>
                    </div>
                ))}
            </div>

            {/* actions */}
            {product.comingSoon ? (
                <div className="mt-7 max-w-md">
                    {product.link === "/product/crimson" ? (
                        <>
                            {/* The Crimson gel blaster routes to the richer /gel-blaster
                                interest form (name/email/phone/what-you-want) instead of
                                the inline email-only waitlist. */}
                            <Link
                                to="/gel-blaster"
                                className="inline-flex w-full items-center justify-center gap-2 rounded-full px-7 py-3.5 font-inter text-[13px] font-semibold uppercase tracking-[0.16em] text-white shadow-[inset_0_-4px_4px_rgba(255,255,255,0.28)] transition-all hover:brightness-110 sm:w-auto"
                                style={{ background: accent }}
                            >
                                Register your interest
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></svg>
                            </Link>
                            <p className="mt-2.5 font-inter text-[12px] leading-relaxed text-[#1a1a1a]/55">
                                Tell us what you want from the Crimson and get first access at launch.
                            </p>
                        </>
                    ) : (
                        <NotifyMe productName={product.name} source={launchSource(product.name)} accent={accent} />
                    )}
                </div>
            ) : (
                <div className="mt-5">
                    {/* ── Buy more, save more ── pick a pack; 2+ gets the squad discount. */}
                    <div className="space-y-2">
                        {PACK_TIERS.map((t, i) => {
                            const sel = i === selectedTier;
                            const price = packPrice(t.qty, t.pct);
                            const was = product.price * t.qty;
                            return (
                                <button
                                    key={t.qty}
                                    type="button"
                                    onClick={() => setSelectedTier(i)}
                                    aria-pressed={sel}
                                    className="flex w-full items-center gap-3 rounded-2xl border-2 px-3.5 py-2.5 text-left transition"
                                    style={{ borderColor: sel ? accent : "rgba(0,0,0,0.1)", background: sel ? `${accent}0a` : "#fff" }}
                                >
                                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border-2" style={{ borderColor: sel ? accent : "rgba(0,0,0,0.25)" }}>
                                        {sel && <span className="h-2.5 w-2.5 rounded-full" style={{ background: accent }} />}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                            <span className="font-instrument text-[17px] leading-none text-[#1a1a1a]">{t.label}</span>
                                            {t.pct > 0 && (
                                                <span className="rounded-full px-2 py-0.5 font-inter text-[10px] font-bold uppercase tracking-wide text-white" style={{ background: accent }}>Save {t.pct}%</span>
                                            )}
                                            {t.popular && (
                                                <span className="rounded-full bg-[#1a1a1a] px-2 py-0.5 font-inter text-[10px] font-bold uppercase tracking-wide text-white">Popular</span>
                                            )}
                                        </div>
                                        <div className="mt-0.5 font-inter text-[11px] text-[#1a1a1a]/50">
                                            {t.qty} {t.qty === 1 ? "unit" : "units"}{t.pct > 0 ? ` · ${inr(Math.round(price / t.qty))} each` : ""}
                                        </div>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <div className="font-instrument text-[17px] leading-none text-[#1a1a1a]">{inr(price)}</div>
                                        {t.pct > 0 && <div className="mt-0.5 font-inter text-[11px] text-[#1a1a1a]/40 line-through">{inr(was)}</div>}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* CTAs */}
                    <div className="mt-4 space-y-2.5">
                        <button
                            type="button"
                            onClick={addTier}
                            className="brutal brutal-press flex h-12 w-full items-center justify-center gap-2 rounded-full font-inter text-[13px] font-bold uppercase tracking-[0.14em] text-white transition hover:brightness-105"
                            style={{ background: accent }}
                        >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8"><path d="M12 5v14M5 12h14" /></svg>
                            Add to cart
                        </button>

                        {CHECKOUT_LIVE && (
                            <button
                                type="button"
                                onClick={buyTier}
                                disabled={buying}
                                className="brutal brutal-press flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1a1a1a] font-inter text-[13px] font-bold uppercase tracking-[0.14em] text-white transition hover:brightness-150 disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                {!buying && (
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" /></svg>
                                )}
                                {buying ? "Starting checkout…" : "Buy it now"}
                            </button>
                        )}

                        {/* Build your own mixed bundle → the Build Your Squad builder. */}
                        <button
                            type="button"
                            onClick={goSquad}
                            className="brutal brutal-press flex h-12 w-full items-center justify-center gap-2 rounded-full font-inter text-[13px] font-bold uppercase tracking-[0.14em] text-[#1a1a1a] transition hover:brightness-95"
                            style={{ background: "#F8F31A" }}
                        >
                            Build your own squad
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"><path d="M5 12h14M13 5l7 7-7 7" /></svg>
                        </button>

                        {buyError && (
                            <p className="text-center font-inter text-[12px] text-red-500">{buyError}</p>
                        )}
                    </div>
                </div>
            )}

            <Link
                to={`${product.link}/3d`}
                className="mt-4 inline-flex items-center gap-2 font-inter text-[12px] font-bold uppercase tracking-[0.16em] text-[#1a1a1a]/70 transition hover:gap-3 hover:text-[#1a1a1a]"
            >
                Experience it in 3D
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M5 12h14M13 5l7 7-7 7" /></svg>
            </Link>

            {/* trust row — each badge gets a meaningful icon (D2C convention) */}
            <div className="mt-7 grid grid-cols-2 gap-2.5 border-t border-black/10 pt-6 font-inter text-[12px] text-[#1a1a1a]/65 sm:grid-cols-4">
                {[
                    { label: "Made in India", icon: <><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><path d="M4 22v-7" /></> },
                    { label: "Free shipping", icon: <><rect x="1" y="6" width="13" height="10" rx="1" /><path d="M14 9h4l3 3v4h-7z" /><circle cx="6" cy="18" r="1.8" /><circle cx="17" cy="18" r="1.8" /></> },
                    { label: "6-day replacements", icon: <><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></> },
                    { label: "Secure checkout", icon: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></> },
                ].map(({ label, icon }) => (
                    <span key={label} className="flex items-center gap-1.5">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
                        {label}
                    </span>
                ))}
            </div>
        </div>
    );
}

/* Full-screen zoom lightbox (Amazon-style). Click/tap the image to toggle a 2.4x
   zoom; moving the pointer (desktop) or dragging (mobile) pans by steering the
   transform-origin. Thumbnails switch the image; Esc / backdrop / X closes. */
function ZoomModal({ images, index, setIndex, onClose, tint }) {
    const [zoom, setZoom] = useState(false);
    const [origin, setOrigin] = useState({ x: 50, y: 50 });
    const frameRef = useRef(null);
    const videoRef = useRef(null);
    // Horizontal swipe (when not zoomed) flips to the prev/next image. `swiped`
    // stops that same gesture from also toggling zoom via the click handler.
    const swipe = useRef({ x: 0, y: 0, swiped: false });
    // The lightbox video autoplays WITH controls; force it to start MUTED (same
    // unreliable-`muted`-prop caveat as the inline gallery clip) so opening the
    // lightbox never blasts audio. The visitor unmutes via the native controls.
    useEffect(() => { const v = videoRef.current; if (v) { v.muted = true; } }, [index]);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [onClose]);

    const track = (clientX, clientY) => {
        const el = frameRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        setOrigin({
            x: Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)),
            y: Math.min(100, Math.max(0, ((clientY - r.top) / r.height) * 100)),
        });
    };

    return createPortal(
        <div className="fixed inset-0 z-[100] flex flex-col bg-black/90 backdrop-blur-sm" role="dialog" aria-modal="true">
            <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>

            <div className="flex flex-1 items-center justify-center p-4" onClick={onClose}>
                <div
                    ref={frameRef}
                    onClick={(e) => {
                        e.stopPropagation();
                        if (swipe.current.swiped) { swipe.current.swiped = false; return; }
                        if (isVideo(images[index])) return; // let the video's own controls handle clicks
                        setZoom((z) => !z);
                    }}
                    onMouseMove={(e) => { if (zoom) track(e.clientX, e.clientY); }}
                    onTouchStart={(e) => {
                        if (zoom || !e.touches[0]) return;
                        swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, swiped: false };
                    }}
                    onTouchMove={(e) => {
                        if (zoom && e.touches[0]) { track(e.touches[0].clientX, e.touches[0].clientY); return; }
                        if (e.touches[0] && Math.abs(e.touches[0].clientX - swipe.current.x) > 10) swipe.current.swiped = true;
                    }}
                    onTouchEnd={(e) => {
                        if (zoom || images.length < 2 || !e.changedTouches[0]) return;
                        const dx = e.changedTouches[0].clientX - swipe.current.x;
                        const dy = e.changedTouches[0].clientY - swipe.current.y;
                        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
                            setIndex((i) => (i + (dx < 0 ? 1 : -1) + images.length) % images.length);
                            setZoom(false);
                        }
                    }}
                    className={`relative max-h-[82vh] overflow-hidden rounded-2xl ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
                    style={{ touchAction: zoom ? "none" : "pan-y" }}
                >
                    {isVideo(images[index]) ? (
                        <video
                            key={images[index]}
                            ref={videoRef}
                            src={images[index]}
                            autoPlay
                            muted
                            loop
                            playsInline
                            controls
                            className="max-h-[82vh] w-auto select-none bg-black object-contain"
                        />
                    ) : (
                        <img
                            src={images[index]}
                            alt=""
                            draggable="false"
                            className="max-h-[82vh] w-auto select-none bg-[#f1f0ed] object-contain transition-transform duration-200"
                            style={{ transform: zoom ? "scale(2.4)" : "scale(1)", transformOrigin: `${origin.x}% ${origin.y}%`, ...(tint || {}) }}
                        />
                    )}
                    {!zoom && !isVideo(images[index]) && (
                        <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/55 px-3 py-1 font-inter text-[11px] font-semibold text-white">Tap to zoom</span>
                    )}
                </div>
            </div>

            {images.length > 1 && (
                <div className="flex items-center justify-center gap-2.5 p-4" onClick={(e) => e.stopPropagation()}>
                    {images.map((img, i) => (
                        <button
                            key={img}
                            type="button"
                            onClick={() => { setIndex(i); setZoom(false); }}
                            aria-label={isVideo(img) ? "Play video" : `Image ${i + 1}`}
                            className="relative h-14 w-14 overflow-hidden rounded-lg border-2 bg-[#f1f0ed] transition"
                            style={{ borderColor: i === index ? "#fff" : "rgba(255,255,255,0.25)" }}
                        >
                            {isVideo(img) ? (
                                <>
                                    <video src={img} muted playsInline preload="metadata" className="h-full w-full bg-[#18181b] object-cover" />
                                    <span className="pointer-events-none absolute inset-0 grid place-items-center text-white">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                                    </span>
                                </>
                            ) : (
                                <img src={img} alt="" style={tint} className="h-full w-full object-contain p-1" />
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>,
        document.body,
    );
}

/* Image gallery with thumbnails. The main image opens the zoom lightbox on tap,
   and flips to the prev/next image on a horizontal drag/swipe (mouse, touch or
   pen — via pointer events), the on-image arrows, the arrow keys, or thumbnails. */
function Gallery({ product, images, tint }) {
    const [active, setActive] = useState(0);
    const [zoomOpen, setZoomOpen] = useState(false);
    const srcs = images.map(productImg);
    const multi = srcs.length > 1;
    const go = (dir) => setActive((i) => (i + dir + srcs.length) % srcs.length);

    // Field-test video sound. Autoplay must start MUTED (every browser blocks
    // autoplaying audio), so the clip plays silently and a speaker button lets
    // the visitor turn sound on with a real tap. Reset to muted whenever the
    // shown media changes (colour switch or a new slide), and mute the inline
    // clip when the zoom lightbox opens so two videos never play at once.
    const videoRef = useRef(null);
    const [soundOn, setSoundOn] = useState(false);
    const activeSrc = srcs[active];
    const activeIsVideo = isVideo(activeSrc);
    // Reset to muted whenever the shown media changes (colour switch / new slide).
    useEffect(() => { setSoundOn(false); }, [activeSrc]);
    // Mute the inline clip when the zoom lightbox opens, so two videos never
    // play at once.
    useEffect(() => { if (zoomOpen) { setSoundOn(false); } }, [zoomOpen]);
    // Pin the DOM `muted` PROPERTY imperatively — this is the single source of
    // truth. React does not reliably apply a JSX `muted` attribute, and react-snap
    // prerenders the <video> with no `muted` attribute at all, so a plain
    // `muted` prop can let autoplay leak sound now that these clips carry audio.
    // Keep it muted unless the visitor explicitly tapped the sound button.
    useEffect(() => {
        const v = videoRef.current;
        if (v) {
            v.muted = !soundOn;
            if (soundOn) { v.play().catch(() => {}); }
        }
    }, [soundOn, activeSrc]);
    const toggleSound = (e) => {
        e.stopPropagation();
        setSoundOn((s) => !s);
    };

    // Drag/swipe via pointer events so it works on desktop (mouse) AND mobile
    // (touch). `swiped` stops a drag from also opening the zoom lightbox.
    const drag = useRef({ x: 0, y: 0, active: false, swiped: false });
    const onPointerDown = (e) => {
        drag.current = { x: e.clientX, y: e.clientY, active: true, swiped: false };
    };
    const onPointerMove = (e) => {
        if (drag.current.active && Math.abs(e.clientX - drag.current.x) > 8) drag.current.swiped = true;
    };
    const onPointerUp = (e) => {
        if (!drag.current.active) return;
        drag.current.active = false;
        if (!multi) return;
        const dx = e.clientX - drag.current.x;
        const dy = e.clientY - drag.current.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    };

    return (
        <div className="lg:sticky lg:top-28 lg:self-start">
            <div
                role="button"
                tabIndex={0}
                aria-label="Product image. Swipe or use the arrows to change it, tap to zoom."
                onClick={() => {
                    if (drag.current.swiped) { drag.current.swiped = false; return; }
                    setZoomOpen(true);
                }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={() => { drag.current.active = false; }}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setZoomOpen(true); }
                    else if (multi && e.key === "ArrowRight") go(1);
                    else if (multi && e.key === "ArrowLeft") go(-1);
                }}
                className="brutal-accent group relative block aspect-square w-full cursor-zoom-in select-none overflow-hidden rounded-3xl bg-[#f1f0ed]"
                style={{ "--accent": product.accent, touchAction: "pan-y" }}
            >
                {isVideo(srcs[active]) ? (
                    <video
                        key={srcs[active]}
                        ref={videoRef}
                        src={srcs[active]}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        className="pointer-events-none h-full w-full select-none bg-[#18181b] object-cover"
                    />
                ) : (
                    <img src={srcs[active]} alt={`${product.name} view ${active + 1}`} draggable="false" style={tint} className="pointer-events-none h-full w-full select-none object-contain p-6" />
                )}
                {product.comingSoon && (
                    <span className="absolute left-4 top-4 rounded-full px-3 py-1 font-inter text-[11px] font-bold uppercase tracking-[0.18em] text-white" style={{ background: product.accent }}>
                        Coming soon
                    </span>
                )}
                {multi && (
                    <>
                        {/* Prev / next arrows — a click works on every device; drag/swipe too. */}
                        <button
                            type="button"
                            aria-label="Previous image"
                            onClick={(e) => { e.stopPropagation(); go(-1); }}
                            className="absolute left-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-[#1a1a1a] shadow-sm transition hover:bg-white"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M15 6l-6 6 6 6" /></svg>
                        </button>
                        <button
                            type="button"
                            aria-label="Next image"
                            onClick={(e) => { e.stopPropagation(); go(1); }}
                            className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-[#1a1a1a] shadow-sm transition hover:bg-white"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M9 6l6 6-6 6" /></svg>
                        </button>
                        <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-1 font-inter text-[11px] font-semibold tabular-nums text-white">
                            {active + 1} / {srcs.length}
                        </span>
                    </>
                )}
                <span className="pointer-events-none absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-white/80 text-[#1a1a1a] shadow-sm transition group-hover:bg-white">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3M11 8v6M8 11h6" /></svg>
                </span>
                {activeIsVideo && (
                    <button
                        type="button"
                        aria-label={soundOn ? "Mute video" : "Tap for sound"}
                        onClick={toggleSound}
                        className="absolute right-3 top-3 z-[2] grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/70"
                    >
                        {soundOn ? (
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></svg>
                        ) : (
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M22 9l-6 6" /><path d="M16 9l6 6" /></svg>
                        )}
                    </button>
                )}
            </div>
            <div className="mt-3 flex gap-3">
                {srcs.map((img, i) => (
                    <button
                        key={images[i]}
                        type="button"
                        onClick={() => setActive(i)}
                        aria-label={isVideo(img) ? "Play field-test video" : `View image ${i + 1}`}
                        className="relative aspect-square w-20 overflow-hidden rounded-xl border-2 bg-[#f1f0ed] transition"
                        style={{ borderColor: i === active ? product.accent : "rgba(0,0,0,0.1)" }}
                    >
                        {isVideo(img) ? (
                            <>
                                <video src={img} muted playsInline preload="metadata" className="h-full w-full bg-[#18181b] object-cover" />
                                <span className="pointer-events-none absolute inset-0 grid place-items-center">
                                    <span className="grid h-7 w-7 place-items-center rounded-full bg-black/55 text-white">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                                    </span>
                                </span>
                            </>
                        ) : (
                            <img src={img} alt="" style={tint} className="h-full w-full object-contain p-1.5" />
                        )}
                    </button>
                ))}
            </div>
            {zoomOpen && <ZoomModal images={srcs} index={active} setIndex={setActive} tint={tint} onClose={() => setZoomOpen(false)} />}
        </div>
    );
}

function FaqItem({ q, a }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="border-b border-black/10">
            <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-4 py-4 text-left">
                <span className="font-inter text-[15px] font-semibold text-[#1a1a1a]">{q}</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className={`shrink-0 text-[#1a1a1a]/50 transition-transform ${open ? "rotate-45" : ""}`}><path d="M12 5v14M5 12h14" /></svg>
            </button>
            {open && <p className="pb-5 pr-8 font-inter text-[14px] leading-relaxed text-[#1a1a1a]/65">{a}</p>}
        </div>
    );
}

function CrossSell({ current }) {
    const others = PRODUCTS.filter((p) => p.link !== current.link);
    return (
        <section className="mx-auto max-w-6xl px-6 py-12 md:px-12">
            <h2 className="font-instrument text-[clamp(28px,4vw,44px)] leading-[0.95] text-[#1a1a1a]">Complete your <span className="text-shimmer">squad</span>.</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {others.map((p) => (
                    <Link key={p.link} to={p.link} className="brutal-accent group flex items-center gap-4 overflow-hidden rounded-3xl bg-[#18181b] p-3 transition-transform hover:-translate-y-1" style={{ "--accent": p.accent }}>
                        <div className="h-20 w-24 shrink-0 overflow-hidden rounded-2xl bg-[#f1f0ed]">
                            <img src={productImg(p.image)} alt={p.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="min-w-0">
                            <div className="font-instrument text-[22px] leading-none" style={{ color: p.accent }}>{p.name}</div>
                            <div className="mt-1 font-inter text-[11px] uppercase tracking-[0.14em] text-white/45">{p.sub}</div>
                            <div className="mt-1.5 font-inter text-[13px] font-bold text-white">{p.comingSoon ? "Coming soon" : inr(p.price)}</div>
                        </div>
                    </Link>
                ))}
                {/* bundle upsell */}
                <Link to="/" state={{ scrollTo: "#squad-packs" }} className="brutal flex flex-col justify-center gap-1 rounded-3xl p-5 text-white transition-transform hover:-translate-y-1" style={{ background: "#F8290A" }}>
                    <span className="font-inter text-[11px] font-bold uppercase tracking-[0.18em] text-white/85">Build Your Squad</span>
                    <span className="font-instrument text-[24px] leading-tight">Bundle up for an EXTRA 16% off</span>
                    <span className="mt-1 inline-flex items-center gap-1.5 font-inter text-[12px] font-bold uppercase tracking-[0.12em]">Start building <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"><path d="M5 12h14M13 5l7 7-7 7" /></svg></span>
                </Link>
            </div>
        </section>
    );
}

/* Reviews grid that collapses to the first couple of reviews and reveals the
   rest on "Show more". The fade is a mask on the clipped container (so it blends
   over whatever is behind, no colour to match); the open height is MEASURED so
   the max-height transition lands exactly on the content and stays smooth. */
function ReviewList({ reviews, accent }) {
    const collapsible = reviews.length > 3;
    const [expanded, setExpanded] = useState(false);
    const innerRef = useRef(null);
    const [fullH, setFullH] = useState(0);

    // Measure the full grid height (it is always fully rendered, just clipped by
    // the wrapper), re-measuring on resize so the expanded height stays correct.
    useEffect(() => {
        const measure = () => {
            if (innerRef.current) setFullH(innerRef.current.scrollHeight);
        };
        measure();
        window.addEventListener("resize", measure);
        return () => {
            window.removeEventListener("resize", measure);
        };
    }, [reviews]);

    const open = expanded || !collapsible;
    const COLLAPSED = 300; // px — about the first two reviews; the next fades out
    const fade = "linear-gradient(to bottom, #000 55%, transparent 100%)";

    return (
        <div className="mt-5">
            <div
                className="overflow-hidden"
                style={{
                    maxHeight: open ? (fullH ? fullH + 4 : "none") : COLLAPSED,
                    transition: "max-height 520ms cubic-bezier(0.4, 0, 0.2, 1)",
                    maskImage: open ? "none" : fade,
                    WebkitMaskImage: open ? "none" : fade,
                }}
            >
                <div ref={innerRef} className="grid gap-4 sm:grid-cols-2">
                    {reviews.map((r, i) => (
                        <div key={i} className="rounded-2xl border border-black/10 bg-white p-5">
                            <div className="flex items-center justify-between gap-3">
                                <Stars accent={accent} filled={Math.round(r.rating)} />
                                {r.verified && (
                                    <span className="font-inter text-[10px] font-semibold uppercase tracking-[0.16em] text-[#1a1a1a]/40">Verified</span>
                                )}
                            </div>
                            {r.title && <h3 className="font-instrument mt-3 text-[18px] leading-tight text-[#1a1a1a]">{r.title}</h3>}
                            <p className="mt-1.5 font-inter text-[14px] leading-relaxed text-[#1a1a1a]/70">{r.body}</p>
                            <p className="mt-3 font-inter text-[12px] text-[#1a1a1a]/45">
                                {r.name}{r.location ? `, ${r.location}` : ""}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {collapsible && (
                <div className="mt-5 flex justify-center">
                    <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => {
                            // re-measure right before toggling so the open height is current
                            if (innerRef.current) setFullH(innerRef.current.scrollHeight);
                            setExpanded((v) => !v);
                        }}
                        className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-5 py-2.5 font-inter text-[12px] font-bold uppercase tracking-[0.14em] text-[#1a1a1a] transition hover:border-black/35"
                    >
                        {expanded ? "Show less" : `Show all ${reviews.length} reviews`}
                        <svg
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.6"
                            className={`transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
                        >
                            <path d="M6 9l6 6 6-6" />
                        </svg>
                    </button>
                </div>
            )}
        </div>
    );
}

export default function ProductPage() {
    const { slug } = useParams();
    const link = "/product/" + slug;
    const product = PRODUCTS.find((p) => p.link === link);
    const details = PRODUCT_DETAILS[link];

    // All hooks run unconditionally (before any early return) to keep hook order
    // stable — useCartItem(link) is safe even when the slug is unknown.
    const [showBar, setShowBar] = useState(false);
    const [colorIdx, setColorIdx] = useState(0);
    const buyRef = useRef(null);
    const { notifyAdded } = useCart();
    // Colour-aware key for the mobile sticky bar (same key the BuyBox uses, so
    // they share the line). Smoke/default -> base key (unchanged black path).
    const pdpCartKey = product && Array.isArray(product.colors) && product.colors.length > 1
        ? colourKey(link, product.colors[colorIdx].id)
        : link;
    const { qty, set } = useCartItem(pdpCartKey);
    useEffect(() => {
        const el = buyRef.current;
        if (!el || typeof IntersectionObserver === "undefined") {
            return undefined;
        }
        // Show the mobile sticky bar once the main buy box has scrolled away.
        const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting), { rootMargin: "-120px 0px 0px 0px" });
        io.observe(el);
        return () => io.disconnect();
    }, [slug]);

    if (!product || !details) {
        return <Navigate to="/404" replace />;
    }
    const accent = product.accent;
    const colors = Array.isArray(product.colors) && product.colors.length > 1 ? product.colors : null;
    const colorTint = colors && colors[colorIdx] && colors[colorIdx].tint ? { filter: colors[colorIdx].tint } : undefined;
    const pdpCartName = colors && colors[colorIdx] && colors[colorIdx].id !== "smoke"
        ? `${product.name} · ${colors[colorIdx].name}`
        : product.name;
    // Colour-specific gallery: only the selected colour's photo(s), so the other
    // colour never appears while viewing one. Shared non-colour shots (the cutout)
    // stay with the default/first colour, which they match.
    const colourImages = colors ? colors.map((c) => c.image) : [];
    const sharedGallery = details.gallery.filter((g) => !colourImages.includes(g));
    // The field-test video sits right after the main photo and shows for BOTH
    // colourways (it features both), so it stays in the gallery on colour change.
    const vid = details.video ? [details.video] : [];
    const galleryImages = colors
        ? (colorIdx === 0 ? [colors[colorIdx].image, ...vid, ...sharedGallery] : [colors[colorIdx].image, ...vid])
        : [...details.gallery, ...vid];
    const summary = getReviewSummary(link);
    const reviews = getReviews(link);

    return (
        <main className="dot-grid relative w-full text-[#1a1a1a]">
            <LandingNav />
            <SectionDots variant="pdp" />

            {/* ── Gallery + buy box ── */}
            <section id="pdp-top" className="mx-auto max-w-6xl px-6 pb-12 pt-32 md:px-12">
                {/* Mobile: title above the pics (heading -> pics -> price order). */}
                <ProductHeader product={product} className="mb-5 lg:hidden" />
                <div ref={buyRef} className="grid gap-6 lg:grid-cols-2 lg:gap-14">
                    <Gallery key={colorIdx} product={product} images={galleryImages} tint={colorTint} />
                    <BuyBox product={product} details={details} colors={colors} colorIdx={colorIdx} onPickColor={setColorIdx} />
                </div>
            </section>

            {/* ── Highlights ── */}
            <section className="border-y border-black/10 bg-white/60">
                <div className="mx-auto grid max-w-6xl gap-6 px-6 py-10 sm:grid-cols-2 lg:grid-cols-4 md:px-12">
                    {details.highlights.map((h) => (
                        <div key={h.title} className="flex flex-col gap-2">
                            <span className="grid h-11 w-11 place-items-center rounded-2xl text-white" style={{ background: accent }}><HiIcon name={h.icon} /></span>
                            <h3 className="font-instrument text-[22px] leading-none text-[#1a1a1a]">{h.title}</h3>
                            <p className="font-inter text-[13.5px] leading-relaxed text-[#1a1a1a]/60">{h.text}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── Specs + what's in the box ── */}
            <section id="pdp-specs" className="mx-auto max-w-6xl px-6 py-12 md:px-12">
                <div className="grid gap-12 lg:grid-cols-2">
                    <div>
                        <h2 className="font-instrument text-[clamp(28px,4vw,40px)] leading-[0.95] text-[#1a1a1a]">The numbers.</h2>
                        <dl className="mt-6 divide-y divide-black/10 border-y border-black/10">
                            {product.stats.map((s) => (
                                <div key={s.label} className="flex items-baseline justify-between py-3">
                                    <dt className="font-inter text-[13px] font-medium uppercase tracking-[0.12em] text-[#1a1a1a]/55">{s.label}</dt>
                                    <dd className="font-instrument text-[20px] text-[#1a1a1a]" style={product.comingSoon ? { filter: "blur(5px)" } : undefined}>{s.value}</dd>
                                </div>
                            ))}
                        </dl>
                        {product.stats.some((s) => /\*/.test(s.value)) && (
                            <p className="mt-3 font-inter text-[11px] text-[#1a1a1a]/40">* Play time varies with usage and fill level.</p>
                        )}
                    </div>
                    <div>
                        <h2 className="font-instrument text-[clamp(28px,4vw,40px)] leading-[0.95] text-[#1a1a1a]">What you get.</h2>
                        <ul className="mt-6 space-y-3">
                            {details.whatsInBox.map((item) => (
                                <li key={item} className="flex items-center gap-3 font-inter text-[15px] text-[#1a1a1a]/75">
                                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-white" style={{ background: accent }}>
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2"><path d="M20 6 9 17l-5-5" /></svg>
                                    </span>
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            {/* ── Reviews ── */}
            <section id="reviews" className="border-y border-black/10 bg-white/60">
                <div className="mx-auto max-w-6xl px-6 py-10 md:px-12">
                    <span className="font-inter text-[11px] font-semibold uppercase tracking-[0.3em]" style={{ color: accent }}>Ratings and reviews</span>
                    {summary.count > 0 ? (
                        <>
                            <div className="mt-5 flex flex-wrap items-center gap-4 rounded-3xl border border-black/10 bg-white p-7">
                                <span className="font-instrument text-[44px] leading-none text-[#1a1a1a]">{summary.avg}</span>
                                <div>
                                    <Stars accent={accent} filled={Math.round(summary.avg)} />
                                    <p className="mt-1 font-inter text-[13px] text-[#1a1a1a]/55">
                                        {summary.count} review{summary.count === 1 ? "" : "s"}
                                    </p>
                                </div>
                            </div>
                            <ReviewList reviews={reviews} accent={accent} />
                        </>
                    ) : (
                        <div className="mt-5 flex flex-col items-start gap-5 rounded-3xl border border-black/10 bg-white p-7 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <div className="flex items-center gap-3">
                                    <Stars accent={accent} filled={0} />
                                    <span className="font-instrument text-[22px] text-[#1a1a1a]">No reviews yet</span>
                                </div>
                                <p className="mt-2 max-w-md font-inter text-[14px] text-[#1a1a1a]/60">
                                    Be the first to tell the squad how the {product.name} performs on the field.
                                </p>
                            </div>
                            <Link to="/contact" className="brutal brutal-press inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 font-inter text-[12px] font-bold uppercase tracking-[0.14em] text-[#1a1a1a]">
                                Write a review
                            </Link>
                        </div>
                    )}
                </div>
            </section>

            {/* ── FAQ ── */}
            <section id="pdp-faq" className="mx-auto max-w-3xl px-6 py-12 md:px-12">
                <h2 className="font-instrument text-[clamp(28px,4vw,44px)] leading-[0.95] text-[#1a1a1a]">Good to know.</h2>
                <div className="mt-6 border-t border-black/10">
                    {details.faq.map((f) => <FaqItem key={f.q} q={f.q} a={f.a} />)}
                </div>
            </section>

            {/* ── Cross-sell ── */}
            <CrossSell current={product} />

            <LandingFooter />

            {/* ── Mobile sticky add-to-cart bar ── */}
            {!product.comingSoon && showBar && (
                <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 px-4 pt-3 backdrop-blur lg:hidden" style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}>
                    <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
                        <div>
                            <div className="font-inter text-[13px] font-bold text-[#1a1a1a]">{pdpCartName}</div>
                            <div className="font-instrument text-[18px] leading-none text-[#1a1a1a]">{inr(product.price)}</div>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                set((qty || 0) + 1);
                                trackEvent("add_to_cart", { currency: "INR", value: product.price || 0, items: [{ item_id: pdpCartKey, item_name: pdpCartName }] });
                                notifyAdded(pdpCartName);
                            }}
                            className="inline-flex items-center gap-2 rounded-full px-6 py-3 font-inter text-[13px] font-bold uppercase tracking-[0.12em] text-white shadow-[0_10px_30px_-8px_rgba(0,0,0,0.4)] active:scale-[0.99]"
                            style={{ background: accent }}
                        >
                            Add to cart
                        </button>
                    </div>
                </div>
            )}
        </main>
    );
}
