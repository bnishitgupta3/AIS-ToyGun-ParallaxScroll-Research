import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useCart, PRODUCT_LOOKUP } from "@/lib/cart";
import { scrollToSection } from "@/lib/scrollToSection";
import { asset } from "@/lib/asset";
import { startCheckout } from "@/lib/checkout";
import NotifyMe from "@/components/showcase/NotifyMe";

const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");

/* Transparent product cutout for a line thumbnail: mp5k.jpg -> /cutout/mp5k.webp */
const cutout = (img) =>
    asset("/assets/products/cutout/" + img.replace(/\.(jpg|jpeg|png)$/i, ".webp"));

/* Line thumbnail: prefer the transparent cutout; if a colour variant has no
   cutout (e.g. the blue shots), fall back to the raw product photo on error. */
function CutoutThumb({ file, className }) {
    const [src, setSrc] = useState(() => cutout(file));
    const fellBack = useRef(false);
    return (
        <img
            src={src}
            alt=""
            draggable="false"
            loading="lazy"
            decoding="async"
            onError={() => {
                if (!fellBack.current) {
                    fellBack.current = true;
                    setSrc(asset("/assets/products/" + file));
                }
            }}
            className={className}
        />
    );
}

/* Checkout gate — lets prod ship the full site WITHOUT a live checkout until
   Shopflo + live payments are ready. Default ON (dev + Cloudflare preview, so
   checkout stays testable); the AWS prod build sets REACT_APP_CHECKOUT_LIVE
   ="false" to hold it behind a waitlist. Flip/remove that env to open checkout. */
const CHECKOUT_LIVE = process.env.REACT_APP_CHECKOUT_LIVE !== "false";

/* "Coming soon" + cart-review panel — slides in from the RIGHT on desktop
   (md+) and from the BOTTOM as a partial sheet on mobile (~70% of viewport).
   Mobile gets a sheet (not a full takeover) so the underlying page context
   stays visible behind a dim backdrop, dismissible by backdrop tap, close
   button, or ESC.

   Single global instance mounted in App. Opened from anywhere by calling
   useCart().openDrawer(product?).

   ─── SHOPIFY SWAP ──────────────────────────────────────────────────────────
   When Shopify is integrated:
     • The line-item list below stays — only the data source changes (read
       from the Shopify cart query instead of our local items map).
     • The qty +/- buttons currently hit useCartItem(key); swap those calls
       for cartLinesUpdate mutations on the Shopify cart.
     • "Notify me at launch" (the placeholder CTA) becomes "Checkout" and
       redirects to `cart.checkoutUrl`. */
export default function BuyNowSheet({ open, product, onClose }) {
    const { items, setQty, total, blasters, subtotal, squadDiscount, squadCode } = useCart();
    const hasItems = total > 0;
    const navigate = useNavigate();
    const location = useLocation();

    // Empty-cart CTA → jump to the Arsenal (product grid). Close the drawer
    // first; on the homepage scroll straight there, otherwise route home and let
    // LandingPage's scrollTo handler land it.
    const goToArsenal = () => {
        onClose();
        if (location.pathname === "/") {
            setTimeout(() => scrollToSection("#arsenal"), 60);
        } else {
            navigate("/", { state: { scrollTo: "#arsenal" } });
        }
    };

    // Checkout — hand the cart to Shopify's Storefront API and redirect to the
    // hosted checkout (Razorpay + COD live there). No backend: the public
    // Storefront token plus Shopify enforce prices and the bundle discount gate.
    const [checkingOut, setCheckingOut] = useState(false);
    const [checkoutError, setCheckoutError] = useState("");
    const handleCheckout = async () => {
        if (checkingOut) return;
        setCheckoutError("");
        setCheckingOut(true);
        try {
            const res = await startCheckout(items);
            if (res && res.redirectUrl) {
                window.location.href = res.redirectUrl; // leaves the SPA for hosted checkout
            } else {
                setCheckingOut(false); // provider opened its own checkout (e.g. Shopflo overlay)
            }
        } catch (e) {
            setCheckoutError(e.message || "Something went wrong. Please try again.");
            setCheckingOut(false);
        }
    };

    // A checkout redirect leaves the SPA; if the visitor comes BACK (browser
    // back / bfcache restore) React state is frozen with checkingOut=true and the
    // button stays stuck on "Starting checkout…". Reset it when the page is shown
    // again, and whenever the drawer (re)opens, so Checkout is clickable again.
    useEffect(() => {
        const reset = () => {
            setCheckingOut(false);
            setCheckoutError("");
        };
        window.addEventListener("pageshow", reset);
        return () => window.removeEventListener("pageshow", reset);
    }, []);
    useEffect(() => {
        if (open) {
            setCheckingOut(false);
            setCheckoutError("");
        }
    }, [open]);

    // Build a render list of { key, name, qty } from the items map.
    const lines = Object.entries(items).map(([key, qty]) => {
        const info = PRODUCT_LOOKUP[key] || { name: key.replace(/^\//, ""), sub: "" };
        // Gross (undiscounted) line value — bundles valued from their contents, so
        // lines sum to the pre-discount total that the squad discount line reduces.
        const gross = info.contents
            ? info.contents.reduce((s, c) => s + c.qty * (PRODUCT_LOOKUP[c.link]?.price || 0), 0) * qty
            : (info.price || 0) * qty;
        return { key, qty, gross, ...info };
    });
    // Cross-sell — "similar items" to finish the loadout, straight from the
    // drawer (standard D2C mini-cart upsell: Away / Warby Parker / Allbirds,
    // lifting AOV + conversion). Pool = every buyable colourway (black + the new
    // Hydro Blue) plus the coming-soon gun, minus whatever's already in the cart,
    // capped so the drawer stays tidy. Each row carries a photo + price.
    const crossSell = Object.entries(PRODUCT_LOOKUP)
        .filter(([key, v]) => !v.bundle && !(items[key] > 0))
        .map(([key, v]) => ({ key, ...v }))
        .slice(0, 3);
    // Lock body scroll while open; close on ESC. Adding "sheet-open" to body
    // lets global chrome (nav, section dots) hide itself via CSS.
    // Reset the scroll body to the top every time the drawer opens, so reopening
    // never restores a previous scroll position.
    const bodyRef = useRef(null);
    useEffect(() => {
        if (!open) return;
        if (bodyRef.current) bodyRef.current.scrollTop = 0;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        document.body.classList.add("sheet-open");
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            document.body.classList.remove("sheet-open");
            window.removeEventListener("keydown", onKey);
        };
    }, [open, onClose]);

    /* Keep the sheet mounted-but-hidden when fully closed. On Android the
       translate-off-screen alone left a white sliver/rectangle peeking at the
       bottom (dynamic-viewport quirk); once the slide-out finishes we also flag
       it `visibility: hidden` so it's guaranteed gone. */
    const [visible, setVisible] = useState(open);
    useEffect(() => {
        if (open) {
            setVisible(true);
            return;
        }
        const t = setTimeout(() => setVisible(false), 350); // after slide-out
        return () => clearTimeout(t);
    }, [open]);

    // Portal into <body> so `position: fixed` escapes any ancestor that creates
    // a containing block (e.g. SpecsPanel uses `transform: translateX(-24px)`
    // for its slide-in; any transformed ancestor traps fixed-positioned
    // descendants and made the sheet appear on initial load in the middle of
    // the SpecsPanel column instead of being off-screen to the right).
    if (typeof document === "undefined") return null;
    return createPortal(
        <div
            aria-hidden={!open}
            className={`fixed inset-0 z-[60] ${open ? "" : "pointer-events-none"}`}
        >
            {/* Backdrop */}
            <div
                onClick={onClose}
                className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
                    open ? "opacity-100" : "opacity-0"
                }`}
            />

            {/* Panel — bottom sheet on mobile, right drawer on md+ */}
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Buy Now"
                className={`absolute left-0 right-0 bottom-0 flex max-h-[75vh] flex-col rounded-t-3xl bg-white shadow-2xl transition-transform duration-300 ease-out
                    md:left-auto md:right-0 md:top-0 md:bottom-0 md:h-full md:max-h-none md:w-[440px] md:rounded-l-3xl md:rounded-tr-none
                    ${!visible ? "invisible" : ""}
                    ${
                        open
                            ? "translate-y-0 md:translate-x-0"
                            : "translate-y-full md:translate-y-0 md:translate-x-full"
                    }`}
            >
                {/* Mobile grab handle */}
                <div className="flex justify-center pt-3 md:hidden">
                    <span className="h-1.5 w-12 rounded-full bg-zinc-300" />
                </div>

                {/* Close button */}
                <button
                    type="button"
                    aria-label="Close"
                    onClick={onClose}
                    className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                </button>

                {/* Scroll body — the item list + cross-sell scroll here, so the
                    sticky action bar below stays put (fixes the "can't tell it
                    scrolls / CTA buried at the bottom" feel on phones). */}
                <div ref={bodyRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-7 pb-6 pt-10 md:px-10 md:pt-16">
                    <h2 className="font-instrument text-[clamp(28px,5.5vw,46px)] leading-[0.95] tracking-tight text-[#1a1a1a]">
                        {hasItems
                            ? blasters === 1
                                ? "1 blaster ready."
                                : `${blasters} blasters ready.`
                            : "Your cart is empty."}
                    </h2>

                    <p className="mt-4 font-inter text-[14px] leading-relaxed text-[#1a1a1a]/65 sm:text-[15px]">
                        {hasItems
                            ? "Review your squad below, then head to secure checkout."
                            : "Nothing here yet. Add a blaster and it is one tap from your door."}
                    </p>

                    {/* ── Cart line items (when present). On Shopify swap, replace
                          this list with Shopify cart-line nodes and call
                          cartLinesUpdate instead of setQty. ── */}
                    {hasItems && (
                        <ul className="mt-7 divide-y divide-[#1a1a1a]/10 rounded-2xl border border-[#1a1a1a]/10">
                            {lines.map((line) => {
                                // SKU thumbnail(s): a single product shows its own
                                // cutout; a bundle shows the cutouts of the guns
                                // inside it (up to two, overlapped).
                                const thumbs = (line.contents
                                    ? line.contents.map((c) => PRODUCT_LOOKUP[c.link]?.image)
                                    : [line.image]
                                ).filter(Boolean).slice(0, 2);
                                const tint = line.accent || "#F8290A";
                                return (
                                <li
                                    key={line.key}
                                    className="flex items-center justify-between gap-3 px-4 py-3"
                                >
                                    {/* SKU image — transparent cutout on an accent-tinted chip */}
                                    <div
                                        className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#1a1a1a]/10"
                                        style={{ background: `${tint}14` }}
                                    >
                                        {thumbs.length >= 2 ? (
                                            <>
                                                <CutoutThumb file={thumbs[0]} className="absolute left-0.5 top-1/2 w-9 -translate-y-1/2 -rotate-6 drop-shadow-[0_4px_6px_rgba(0,0,0,0.18)]" />
                                                <CutoutThumb file={thumbs[1]} className="absolute right-0.5 top-1/2 w-9 -translate-y-1/2 rotate-6 drop-shadow-[0_4px_6px_rgba(0,0,0,0.18)]" />
                                            </>
                                        ) : thumbs.length === 1 ? (
                                            <CutoutThumb file={thumbs[0]} className="w-12 -rotate-6 drop-shadow-[0_4px_6px_rgba(0,0,0,0.18)]" />
                                        ) : (
                                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: tint }} />
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        {/* Name links to the product's experience
                                            page; closing the drawer as we go so it
                                            doesn't linger over the new route. */}
                                        {line.contents ? (
                                            /* Bundle: the pack has no page of its own, so the
                                               name is plain text and each blaster inside links
                                               through to that gun's product (experience) page. */
                                            <>
                                                <div className="truncate font-instrument text-[17px] leading-tight text-[#1a1a1a]">
                                                    {line.name}
                                                </div>
                                                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-inter text-[10px] font-semibold uppercase tracking-[0.16em]">
                                                    {line.contents.map((c, i) => (
                                                        <span key={c.link} className="inline-flex items-center gap-1">
                                                            {i > 0 && <span className="text-[#1a1a1a]/25">·</span>}
                                                            <span className="tabular-nums text-[#1a1a1a]/45">{c.qty}×</span>
                                                            <Link
                                                                to={c.link}
                                                                onClick={onClose}
                                                                className="text-[#F8290A] underline-offset-2 transition hover:underline"
                                                            >
                                                                {c.name}
                                                            </Link>
                                                        </span>
                                                    ))}
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <Link
                                                    to={line.key}
                                                    onClick={onClose}
                                                    className="block truncate font-instrument text-[17px] leading-tight text-[#1a1a1a] underline-offset-2 transition hover:underline"
                                                >
                                                    {line.name}
                                                </Link>
                                                {line.sub && (
                                                    <div className="font-inter text-[10px] font-medium uppercase tracking-[0.2em] text-[#1a1a1a]/45">
                                                        {line.sub}
                                                    </div>
                                                )}
                                            </>
                                        )}
                                        {line.gross > 0 && (
                                            <div className="mt-1 font-inter text-[13px] font-bold tabular-nums text-[#F8290A]">
                                                {inr(line.gross)}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        <div className="inline-flex items-center gap-0.5 rounded-full bg-[#1a1a1a]/[0.06] pl-0.5 pr-0.5">
                                            <button
                                                type="button"
                                                aria-label={`Remove one ${line.name}`}
                                                onClick={() => setQty(line.key, line.qty - 1)}
                                                className="grid h-7 w-7 place-items-center rounded-full text-lg leading-none text-[#1a1a1a]/70 transition hover:bg-[#1a1a1a]/10 hover:text-[#1a1a1a]"
                                            >
                                                −
                                            </button>
                                            <span className="min-w-[1.5ch] text-center font-inter text-[13px] font-bold tabular-nums text-[#1a1a1a]">
                                                {line.qty}
                                            </span>
                                            <button
                                                type="button"
                                                aria-label={`Add one ${line.name}`}
                                                onClick={() => setQty(line.key, line.qty + 1)}
                                                className="grid h-7 w-7 place-items-center rounded-full text-lg leading-none text-[#1a1a1a]/70 transition hover:bg-[#1a1a1a]/10 hover:text-[#1a1a1a]"
                                            >
                                                +
                                            </button>
                                        </div>
                                        {/* One-click remove of the WHOLE line (qty→0),
                                            not a −1 step. */}
                                        <button
                                            type="button"
                                            aria-label={`Remove ${line.name} from cart`}
                                            onClick={() => setQty(line.key, 0)}
                                            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#1a1a1a]/35 transition hover:bg-[#F8290A]/10 hover:text-[#F8290A]"
                                        >
                                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M3 6h18" />
                                                <path d="M8 6V4.5A1.5 1.5 0 0 1 9.5 3h5A1.5 1.5 0 0 1 16 4.5V6" />
                                                <path d="M6 6v13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V6" />
                                                <path d="M10 11v5M14 11v5" />
                                            </svg>
                                        </button>
                                    </div>
                                </li>
                                );
                            })}
                        </ul>
                    )}

                    {/* (Subtotal now lives in the sticky action bar below.) */}

                    {/* ── Anticipation flourish (only when cart is empty —
                          when there ARE items the focus belongs on the list) ── */}
                    {!hasItems && (
                        <>
                            <div className="mt-8 w-full max-w-[260px]">
                                <div className="mb-2 flex items-center justify-between font-nokia text-[10px] uppercase tracking-[0.25em] text-[#1a1a1a]/45">
                                    <span>Pressure building</span>
                                    <span>2026</span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1a1a1a]/10">
                                    <div className="buy-now-charge h-full rounded-full bg-[#F8290A]" />
                                </div>
                            </div>

                            <ul className="mt-9 space-y-3 font-inter text-[14px] text-[#1a1a1a]/75">
                                <li className="flex items-start gap-2.5">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F8290A]" />
                                    Early-access pricing for everyone on the list
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F8290A]" />
                                    Free shipping across India, no minimum
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F8290A]" />
                                    First refills bundled, while stocks last
                                </li>
                            </ul>
                        </>
                    )}

                    {/* ── Cross-sell / "you might also like" quick-add ──
                          Add the OTHER blasters straight from the cart. A
                          launched product gets a one-tap "+ Add"; the pre-launch
                          one shows a "Soon" tag (no buy path yet). Mirrors the
                          Arsenal tiles so the flow feels consistent. */}
                    {crossSell.length > 0 && (
                        <div className="mt-8">
                            <div className="font-inter text-[11px] font-semibold uppercase tracking-[0.3em] text-[#1a1a1a]/50">
                                {hasItems ? "Complete your loadout" : "You might also like"}
                            </div>
                            <ul className="mt-3 space-y-2.5">
                                {crossSell.map((p) => (
                                    <li
                                        key={p.key}
                                        className="flex items-center gap-3 rounded-2xl border border-[#1a1a1a]/10 p-2.5"
                                    >
                                        <div
                                            className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#1a1a1a]/10"
                                            style={{ background: `${p.accent}14` }}
                                        >
                                            <CutoutThumb file={p.image} className="w-10 -rotate-6 drop-shadow-[0_4px_6px_rgba(0,0,0,0.18)]" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <Link
                                                to={p.key.split("#")[0]}
                                                onClick={onClose}
                                                className="block truncate font-instrument text-[16px] leading-tight text-[#1a1a1a] underline-offset-2 transition hover:underline"
                                            >
                                                {p.name}
                                            </Link>
                                            <div className="mt-0.5 flex items-center gap-2">
                                                {!p.comingSoon && (
                                                    <span className="font-inter text-[13px] font-bold text-[#1a1a1a]">{inr(p.price)}</span>
                                                )}
                                                <span className="truncate font-inter text-[10px] font-medium uppercase tracking-[0.2em] text-[#1a1a1a]/45">
                                                    {p.sub}
                                                </span>
                                            </div>
                                        </div>
                                        {p.comingSoon ? (
                                            <span
                                                className="shrink-0 rounded-full px-3 py-1.5 font-inter text-[10px] font-bold uppercase tracking-[0.18em]"
                                                style={{ background: `${p.accent}1a`, color: p.accent }}
                                            >
                                                Soon
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                aria-label={`Add ${p.name} to cart`}
                                                onClick={() => setQty(p.key, 1)}
                                                className="inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 font-inter text-[11px] font-semibold uppercase tracking-[0.16em] transition hover:brightness-95"
                                                style={{ background: `${p.accent}14`, color: p.accent }}
                                            >
                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8">
                                                    <path d="M12 5v14M5 12h14" />
                                                </svg>
                                                Add
                                            </button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                </div>

                {/* ── Sticky action bar ── Pinned to the bottom of the sheet so
                      the subtotal + CTA are always reachable without scrolling to
                      the end (the mobile pain point); the list above scrolls on
                      its own. Safe-area padding clears the iOS home indicator, and
                      the soft top-shadow signals there's content scrolling above. */}
                <div className="relative z-10 shrink-0 border-t border-[#1a1a1a]/10 bg-white px-7 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-8px_22px_-16px_rgba(0,0,0,0.25)] md:px-10">
                    {hasItems && (
                        <div className="mb-3.5">
                            {squadDiscount > 0 && (
                                <div className="mb-1.5 flex items-baseline justify-between font-inter text-[13px]">
                                    <span className="font-semibold text-[#15803d]">
                                        Squad discount{squadCode ? ` · ${squadCode}` : ""}
                                    </span>
                                    <span className="font-bold tabular-nums text-[#15803d]">− {inr(squadDiscount)}</span>
                                </div>
                            )}
                            <div className="flex items-baseline justify-between">
                                <div className="font-inter text-[13px] font-semibold text-[#1a1a1a]/70">
                                    Subtotal
                                    <span className="ml-1.5 text-[#1a1a1a]/40">
                                        · {blasters} blaster{blasters === 1 ? "" : "s"}
                                    </span>
                                </div>
                                <div className="font-inter text-[22px] font-extrabold tabular-nums text-[#F8290A]">
                                    {inr(subtotal)}
                                </div>
                            </div>
                            <p className="mt-1 font-inter text-[11px] text-[#1a1a1a]/40">
                                Inclusive of all taxes. Shipping shown at checkout.
                            </p>
                        </div>
                    )}
                    {/* Checkout when there are items → Shopify Storefront API +
                        hosted checkout. Empty cart → a Browse CTA into the Arsenal. */}
                    {hasItems ? (
                        CHECKOUT_LIVE ? (
                            <>
                                <button
                                    type="button"
                                    onClick={handleCheckout}
                                    disabled={checkingOut}
                                    className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-[#F8290A] py-4 font-inter text-[14px] font-bold uppercase tracking-[0.14em] text-white shadow-[inset_0_-4px_4px_rgba(255,255,255,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
                                >
                                    {!checkingOut && (
                                        <svg
                                            width="15" height="15" viewBox="0 0 24 24" fill="none"
                                            stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                                            className="relative -mt-0.5" aria-hidden="true"
                                        >
                                            <rect x="4" y="10" width="16" height="11" rx="2" />
                                            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                                        </svg>
                                    )}
                                    <span className="relative">
                                        {checkingOut ? "Starting checkout…" : "Checkout"}
                                    </span>
                                </button>
                                {checkoutError && (
                                    <p className="mt-2 text-center font-inter text-[12px] text-red-500">
                                        {checkoutError}
                                    </p>
                                )}
                                <p className="mt-2 text-center font-inter text-[11px] text-[#1a1a1a]/40">
                                    Secure checkout. Shipping calculated at the next step.
                                </p>
                            </>
                        ) : (
                            <>
                                <p className="mb-3 text-center font-inter text-[13px] font-semibold text-[#1a1a1a]">
                                    Checkout opens soon.
                                </p>
                                <NotifyMe productName="checkout" source="cart-waitlist" accent="#F8290A" />
                            </>
                        )
                    ) : (
                        <button
                            type="button"
                            onClick={goToArsenal}
                            className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-[#F8290A] py-4 font-inter text-[14px] font-bold uppercase tracking-[0.14em] text-white shadow-[inset_0_-4px_4px_rgba(255,255,255,0.35)] transition hover:brightness-110"
                        >
                            <span className="relative">Browse the arsenal</span>
                            <span className="relative transition-transform group-hover:translate-x-0.5">→</span>
                        </button>
                    )}
                </div>
            </div>
        </div>,
        document.body,
    );
}
