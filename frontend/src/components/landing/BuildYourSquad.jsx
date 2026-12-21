import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useCart, PRODUCT_LOOKUP, colourKey } from "@/lib/cart";
import { PRODUCTS } from "@/components/landing/ArsenalSection";
import { asset } from "@/lib/asset";
import { trackEvent } from "@/lib/analytics";

/* ── Build Your Squad — interactive volume-bundle builder ──
   Replaces the fixed Duo/Squad/Party cards with a flexible "pick your blasters,
   the discount grows with the squad" builder (the Up&Run pattern, adapted to
   our catalogue + group-play positioning).

   Tiers mirror the old packs — 2 / 4 / 6 blasters unlock 10 / 13 / 16% off (so
   margins match the fixed packs). Shipping is free on every order. On
   checkout the selection is added to the shared cart as ONE custom bundle line
   (registered into PRODUCT_LOOKUP at runtime), so the nav badge, drawer and
   subtotal pick it up exactly like a preset pack. */

const RED = "#F8290A";
const YELLOW = "#F8F31A"; // brand yellow — highlights a tier once its count is reached
const inr = (n) => "₹" + Number(Math.round(n)).toLocaleString("en-IN");

const TIERS = [
    { units: 2, pct: 10 },
    { units: 4, pct: 13 },
    { units: 6, pct: 16 },
];
const MAX_UNITS = TIERS[TIERS.length - 1].units;
const activeTier = (u) => TIERS.reduce((acc, t) => (u >= t.units ? t : acc), null);
const nextTier = (u) => TIERS.find((t) => u < t.units) || null;

function ProductCard({ p, qtys, setOne }) {
    const accent = p.accent;
    const comingSoon = p.comingSoon;
    // Colourways — a compact swatch row that swaps the photo (only when 2+ colours).
    const colors = Array.isArray(p.colors) && p.colors.length > 1 ? p.colors : null;
    const [colorIdx, setColorIdx] = useState(0);
    const activeColor = colors ? colors[colorIdx] : null;
    // Each colour is its OWN cart line (colourKey), so a blue pick checks out as
    // the blue variant instead of falling back to the base black. The badge +
    // stepper track the SELECTED colour's count; the Panel lists every line.
    const ck = colourKey(p.link, activeColor?.id);
    const qty = qtys[ck] || 0;
    const onAdd = () => setOne(ck, 1);
    const onInc = () => setOne(ck, qty + 1);
    const onDec = () => setOne(ck, qty - 1);
    const imgName = (activeColor && activeColor.image) || p.image;
    const img = imgName ? asset("/assets/products/" + imgName) : null;
    const tint = activeColor && activeColor.tint ? { filter: activeColor.tint } : undefined;
    return (
        <div
            className="brutal-accent group relative flex flex-col overflow-hidden rounded-3xl bg-[#18181b]"
            style={{ "--accent": accent }}
        >
            {/* Whole-tile link to the product page — a stretched overlay. The
                colour swatches and the add/stepper sit above it (relative z-[2])
                so they keep their own clicks; the photo, name and price navigate. */}
            {!comingSoon && (
                <Link to={p.link} aria-label={`View ${p.name}`} className="absolute inset-0 z-[1]" />
            )}

            {/* Photo — edge-to-edge on its light studio bg, matching the Arsenal cards. */}
            <div className="relative aspect-[5/3] overflow-hidden bg-[#f1f0ed]">
                {comingSoon ? (
                    <span className="absolute right-2 top-2 z-10 rounded-full px-2.5 py-1 font-inter text-[9px] font-bold uppercase tracking-[0.18em] text-white" style={{ background: accent }}>
                        Coming Soon
                    </span>
                ) : qty > 0 ? (
                    <span className="absolute left-2 top-2 z-10 grid h-6 min-w-[1.5rem] place-items-center rounded-full px-1.5 font-inter text-[12px] font-bold tabular-nums text-white" style={{ background: accent }}>
                        {qty}
                    </span>
                ) : null}
                {img && (
                    <img src={img} alt={p.name} draggable="false" loading="lazy" decoding="async" style={tint} className="absolute inset-0 h-full w-full object-cover object-center" />
                )}
            </div>

            {/* Accent seam. */}
            <div className="h-[3px] w-full" style={{ background: accent }} />

            {/* Name + price — accent name on charcoal, like the Arsenal. */}
            <div className="flex flex-1 flex-col px-3 pt-3">
                <h3 className="font-instrument text-[clamp(20px,2.4vw,26px)] leading-[0.95]" style={{ color: accent }}>
                    {p.name}
                </h3>
                {comingSoon ? (
                    <span className="mt-1.5 font-inter text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">Launching soon</span>
                ) : (
                    <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="font-inter text-[15px] font-bold text-white">{inr(p.price)}</span>
                        {p.mrp > p.price && <span className="font-inter text-[12px] text-white/40 line-through">{inr(p.mrp)}</span>}
                    </div>
                )}
                {colors && (
                    <div className="relative z-[2] mt-2 flex items-center gap-2">
                        {colors.map((c, i) => (
                            <button
                                key={c.id}
                                type="button"
                                aria-label={`Colour: ${c.name}`}
                                aria-pressed={i === colorIdx}
                                title={c.name}
                                onClick={() => setColorIdx(i)}
                                className="h-4 w-4 rounded-full transition-transform hover:scale-110"
                                style={{
                                    background: c.hex,
                                    boxShadow: i === colorIdx
                                        ? `0 0 0 2px #18181b, 0 0 0 3.5px ${accent}`
                                        : "0 0 0 1px rgba(255,255,255,0.3)",
                                }}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Action. relative z-[2] keeps the buttons above the whole-tile link. */}
            <div className="relative z-[2] mt-3 border-t border-white/10 px-3 pb-3 pt-3">
                {comingSoon ? (
                    <div className="flex h-10 w-full items-center justify-center rounded-full border-2 border-white/15 font-inter text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">
                        Coming soon
                    </div>
                ) : qty === 0 ? (
                    <button
                        type="button"
                        onClick={onAdd}
                        className="brutal flex h-10 w-full items-center justify-center gap-1.5 rounded-full font-inter text-[12px] font-bold uppercase tracking-[0.14em] text-white transition hover:brightness-105"
                        style={{ background: accent }}
                    >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8"><path d="M12 5v14M5 12h14" /></svg>
                        Add
                    </button>
                ) : (
                    <div className="brutal flex h-10 w-full items-center justify-between rounded-full px-1 text-white" style={{ background: accent }}>
                        <button type="button" aria-label="Remove one" onClick={onDec} className="grid h-8 w-8 place-items-center rounded-full text-xl leading-none transition hover:bg-white/20">−</button>
                        <span className="flex-1 text-center font-inter text-[15px] font-bold tabular-nums">{qty}</span>
                        <button type="button" aria-label="Add one" onClick={onInc} className="grid h-8 w-8 place-items-center rounded-full text-xl leading-none transition hover:bg-white/20">+</button>
                    </div>
                )}
            </div>
        </div>
    );
}

function Panel({ units, mrpTotal, pct, finalTotal, youSave, contents, onCheckout, onClear }) {
    const next = nextTier(units);
    const pf = Math.min(1, units / MAX_UNITS);
    return (
        <div className="rounded-3xl border border-black/10 bg-white p-5 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.3)]">
            <div className="flex items-center justify-between">
                <h3 className="font-instrument text-[28px] leading-none text-[#1a1a1a]">Build your Squad</h3>
                {units > 0 && (
                    <button type="button" onClick={onClear} className="font-inter text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1a1a1a]/40 transition hover:text-[#1a1a1a]/70">
                        Clear
                    </button>
                )}
            </div>
            <p className="mt-1 font-inter text-[12px] text-[#1a1a1a]/55">
                An <span className="font-bold text-[#F8290A]">EXTRA</span> discount, stacked on top of our sale prices.
            </p>

            {/* Tier progress — nodes on the bar, each discount % aligned beneath its
                node. Extra horizontal inset (px-6) so the last tier's label, centred
                on the 100% node, clears the card edge instead of clipping it. */}
            <div className="mt-6 px-6">
                <div className="relative h-1.5 rounded-full bg-black/10">
                    <div className="absolute inset-y-0 left-0 rounded-full transition-all duration-300" style={{ width: `${pf * 100}%`, background: RED }} />
                    {TIERS.map((t) => {
                        const on = units >= t.units;
                        return (
                            <div
                                key={t.units}
                                className={`absolute top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 font-inter text-[10px] font-bold tabular-nums ${on ? "text-[#1a1a1a]" : "border-black/15 bg-white text-[#1a1a1a]/50"}`}
                                style={{ left: `${(t.units / MAX_UNITS) * 100}%`, ...(on ? { background: YELLOW, borderColor: YELLOW } : {}) }}
                            >
                                {t.units}
                            </div>
                        );
                    })}
                </div>
                <div className="relative mt-3 h-5">
                    {TIERS.map((t) => {
                        const on = units >= t.units;
                        return (
                            <span
                                key={t.units}
                                className="absolute top-0 -translate-x-1/2 whitespace-nowrap font-inter text-[10px] font-bold uppercase tracking-[0.06em]"
                                style={{ left: `${(t.units / MAX_UNITS) * 100}%` }}
                            >
                                {on ? (
                                    <span className="rounded-full px-1.5 py-0.5" style={{ background: YELLOW, color: RED }}>{t.pct}% extra</span>
                                ) : (
                                    <span className="text-[#1a1a1a]/45">{t.pct}% extra</span>
                                )}
                            </span>
                        );
                    })}
                </div>
            </div>

            <p className="mt-4 text-center font-inter text-[14px] font-bold leading-snug text-[#1a1a1a]/80">
                {units === 0
                    ? "Add blasters to unlock an EXTRA bundle discount."
                    : next
                        ? `Add ${next.units - units} more for an EXTRA ${next.pct}% off${next.perk ? " + " + next.perk : ""}.`
                        : "Max EXTRA discount unlocked."}
            </p>

            {/* Contents */}
            <div className="mt-4 space-y-2">
                {contents.length === 0 ? (
                    <p className="font-inter text-[12px] text-[#1a1a1a]/35">No blasters added yet.</p>
                ) : (
                    contents.map((c) => (
                        <div key={c.link} className="flex items-center gap-3 rounded-xl bg-black/[0.03] p-2">
                            <img src={asset("/assets/products/" + c.image)} alt={c.name} className="h-9 w-12 shrink-0 object-contain" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-inter text-[12px] font-semibold text-[#1a1a1a]">{c.name}</p>
                                <p className="font-inter text-[11px] text-[#1a1a1a]/50">{inr(c.price)} × {c.qty}</p>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Trust — meaningful icon per badge (matches the PDP trust row) */}
            <div className="mt-4 grid grid-cols-2 gap-1.5 border-t border-black/5 pt-4 font-inter text-[11px] text-[#1a1a1a]/60">
                {[
                    { label: "Made in India", icon: <><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><path d="M4 22v-7" /></> },
                    { label: "Pressure-tested", icon: <><path d="m12 14 4-4" /><path d="M3.34 19a10 10 0 1 1 17.32 0" /></> },
                    { label: "Year-round play", icon: <path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7z" /> },
                    { label: "Secure checkout", icon: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></> },
                ].map(({ label, icon }) => (
                    <span key={label} className="flex items-center gap-1.5">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={RED} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
                        {label}
                    </span>
                ))}
            </div>

            {/* Total */}
            <div className="mt-4 flex items-end justify-between border-t border-black/5 pt-4">
                <span className="font-inter text-[12px] uppercase tracking-[0.12em] text-[#1a1a1a]/50">Total</span>
                <div className="text-right">
                    {youSave > 0 && <span className="mr-2 font-inter text-[13px] text-[#1a1a1a]/35 line-through">{inr(mrpTotal)}</span>}
                    <span className="font-instrument text-[30px] leading-none text-[#1a1a1a]">{inr(finalTotal)}</span>
                    {youSave > 0 && <p className="mt-0.5 font-inter text-[12px] font-semibold text-[#F8290A]">You save {inr(youSave)}</p>}
                </div>
            </div>

            <button
                type="button"
                disabled={units === 0}
                onClick={onCheckout}
                className="mt-4 w-full rounded-full py-3.5 font-inter text-[13px] font-bold uppercase tracking-[0.14em] text-white transition enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                style={{ background: RED }}
            >
                {units === 0 ? "Add blasters to start" : `Add Squad to Cart · ${inr(finalTotal)}`}
            </button>
        </div>
    );
}

export default function BuildYourSquad({ packsRef }) {
    const { setQty, notifyAdded } = useCart();
    const [qtys, setQtys] = useState({});
    const lastKey = useRef(null);

    // Show the mobile sticky summary bar only while the builder is on screen.
    const sectionRef = useRef(null);
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const el = sectionRef.current;
        if (!el || typeof IntersectionObserver === "undefined") return;
        const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
        io.observe(el);
        return () => io.disconnect();
    }, []);
    const setRefs = (el) => {
        sectionRef.current = el;
        if (typeof packsRef === "function") packsRef(el);
        else if (packsRef) packsRef.current = el;
    };

    const BY_LINK = useMemo(() => Object.fromEntries(PRODUCTS.map((p) => [p.link, p])), []);
    const setOne = (key, q) =>
        setQtys((prev) => {
            const n = { ...prev };
            const c = Math.max(0, q);
            if (!c) delete n[key]; else n[key] = c;
            return n;
        });

    // qtys is keyed by a COLOUR-AWARE key (colourKey): the base link for the
    // default colour, "link#blue" etc. for the others, so every colour is its own
    // bundle line with the right name / image / Shopify variant. Resolve a key
    // back to its product + colour for price / name / image.
    const resolveKey = useCallback(
        (key) => {
            const [link, colorId] = String(key).split("#");
            const product = BY_LINK[link];
            if (!product) return null;
            const colors = Array.isArray(product.colors) ? product.colors : null;
            const color = colorId && colors ? colors.find((c) => c.id === colorId) : null;
            const active = color || (colors && colors[0]) || null;
            return {
                name: color && color.id !== "smoke" ? `${product.name} · ${color.name}` : product.name,
                image: (active && active.image) || product.image,
                price: product.price || 0,
                mrp: product.mrp || product.price || 0,
            };
        },
        [BY_LINK],
    );

    const units = useMemo(() => Object.values(qtys).reduce((s, q) => s + q, 0), [qtys]);
    const listSubtotal = useMemo(
        () => Object.entries(qtys).reduce((s, [k, q]) => s + q * (resolveKey(k)?.price || 0), 0),
        [qtys, resolveKey],
    );
    const mrpTotal = useMemo(
        () => Object.entries(qtys).reduce((s, [k, q]) => s + q * (resolveKey(k)?.mrp || 0), 0),
        [qtys, resolveKey],
    );
    const pct = activeTier(units)?.pct || 0;
    const finalTotal = Math.round(listSubtotal * (1 - pct / 100));
    const youSave = mrpTotal - finalTotal;
    const contents = useMemo(
        () =>
            Object.entries(qtys)
                .filter(([, q]) => q > 0)
                .map(([k, q]) => {
                    const r = resolveKey(k);
                    return { link: k, qty: q, name: r?.name, image: r?.image, price: r?.price || 0 };
                }),
        [qtys, resolveKey],
    );

    const checkout = () => {
        if (units === 0) return;
        // Replace any previous custom squad so the cart recomputes (unique key).
        if (lastKey.current) setQty(lastKey.current, 0);
        const key = "/bundle/custom-" + Date.now();
        PRODUCT_LOOKUP[key] = {
            name: "Your Squad",
            sub: `Custom Bundle · ${units} blasters`,
            accent: RED,
            price: finalTotal,
            bundle: true,
            units,
            contents: contents.map((c) => ({ link: c.link, qty: c.qty, name: c.name })),
        };
        setQty(key, 1);
        lastKey.current = key;
        trackEvent("add_to_cart", {
            currency: "INR",
            value: finalTotal,
            items: contents.map((c) => ({ item_id: c.link, item_name: c.name, quantity: c.qty, item_category: "custom-bundle" })),
        });
        notifyAdded("Your Squad", units);
    };

    return (
        <section ref={setRefs} id="squad-packs" className="relative z-10 w-full px-6 pb-14 pt-14 md:px-12 md:pb-20 md:pt-20">
            <div className="mx-auto max-w-7xl">
                <h2 className="font-instrument text-[clamp(40px,7vw,84px)] leading-[0.9] text-[#1a1a1a]">
                    Build your bundle, <span className="text-shimmer">save more</span>.
                </h2>

                <div className="mt-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
                    <div className="grid grid-cols-2 content-start gap-4 self-start sm:grid-cols-2 lg:col-span-2">
                        {PRODUCTS.filter((p) => p.link !== "/product/crimson").map((p) => (
                            <ProductCard key={p.link} p={p} qtys={qtys} setOne={setOne} />
                        ))}
                    </div>
                    <div className="lg:sticky lg:top-24 lg:self-start">
                        <Panel
                            units={units}
                            mrpTotal={mrpTotal}
                            pct={pct}
                            finalTotal={finalTotal}
                            youSave={youSave}
                            contents={contents}
                            onCheckout={checkout}
                            onClear={() => setQtys({})}
                        />
                    </div>
                </div>
            </div>

            {/* Mobile-only sticky summary — live count / discount / total, tap to add.
                Shown only while the builder is on screen (lg hides it; desktop uses
                the sticky panel instead). */}
            {units > 0 && inView && (
                <div
                    className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 px-3 pt-3 backdrop-blur lg:hidden"
                    style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
                >
                    <button
                        type="button"
                        onClick={checkout}
                        className="flex w-full items-center justify-between rounded-full px-5 py-3 text-white shadow-[0_10px_30px_-8px_rgba(248,41,10,0.55)] transition active:scale-[0.99]"
                        style={{ background: RED }}
                    >
                        <span className="font-inter text-[12px] font-bold uppercase tracking-[0.1em]">
                            {units} blaster{units > 1 ? "s" : ""}{pct > 0 ? ` · ${pct}% extra` : ""}
                        </span>
                        <span className="flex items-center gap-2">
                            <span className="font-inter text-[15px] font-bold tabular-nums">{inr(finalTotal)}</span>
                            <span className="font-inter text-[11px] font-bold uppercase tracking-[0.12em]">Add →</span>
                        </span>
                    </button>
                </div>
            )}
        </section>
    );
}
