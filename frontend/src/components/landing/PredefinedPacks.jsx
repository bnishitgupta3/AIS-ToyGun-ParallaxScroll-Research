import { useCart } from "@/lib/cart";
import { asset } from "@/lib/asset";
import { trackEvent } from "@/lib/analytics";

/* ── Ready-made packs ──
   Two PRE-DEFINED bundle packs that sit ABOVE the custom Build Your Squad
   builder. Unlike the builder (which stacks a SQUAD code on the sale price),
   each pack is its OWN Shopify SKU with the discount BAKED IN, and the 4-Pack
   is deliberately 2% deeper (15%) than the custom 4-unit tier (13%) so the
   curated pack is the better deal. Adds a single pack line to the cart
   ("/pack/duo" | "/pack/squad4"); checkout maps it to the pack's bundle SKU. */

const RED = "#F8290A";
const inr = (n) => "₹" + Number(Math.round(n)).toLocaleString("en-IN");

const PACKS = [
    {
        key: "/pack/duo",
        name: "Duo Pack",
        tagline: "Two blasters, instantly matched",
        pct: 10,
        price: 2338,
        mrp: 3998, // sum of the two MRPs (₹1,999 each)
        items: [
            { name: "MP5K", colour: "Black", image: "mp5k.jpg" },
            { name: "M416", colour: "Hydro Blue", image: "m416-blue.jpg" },
        ],
    },
    {
        key: "/pack/squad4",
        name: "Squad 4-Pack",
        tagline: "The full arsenal, both colourways",
        pct: 15,
        price: 4417,
        mrp: 7996, // sum of four MRPs
        best: true,
        items: [
            { name: "MP5K", colour: "Black", image: "mp5k.jpg" },
            { name: "MP5K", colour: "Hydro Blue", image: "mp5k-blue.jpg" },
            { name: "M416", colour: "Black", image: "m416.jpg" },
            { name: "M416", colour: "Hydro Blue", image: "m416-blue.jpg" },
        ],
    },
];

function PackCard({ pack, onAdd }) {
    const save = pack.mrp - pack.price;
    return (
        <div
            className={`relative flex flex-col overflow-hidden rounded-3xl bg-white transition ${
                pack.best
                    ? "ring-2 ring-[#F8290A] shadow-[0_28px_70px_-30px_rgba(248,41,10,0.5)] md:-translate-y-1.5"
                    : "border border-black/10"
            }`}
        >
            {/* Recommended ribbon — subscription-style, nudges shoppers to the pack. */}
            {pack.best && (
                <div className="flex items-center justify-center gap-1.5 bg-[#F8290A] py-2 font-inter text-[11px] font-bold uppercase tracking-[0.2em] text-white">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
                    </svg>
                    Recommended · Best value
                </div>
            )}

            {/* Discount badge + the exact colourways inside the pack. */}
            <div className="relative bg-[#f1f0ed] px-6 pb-4 pt-6">
                {/* Big discount badge — the headline benefit. */}
                <div className="absolute right-4 top-4 z-10 flex flex-col items-center rounded-2xl bg-[#F8290A] px-3 py-1.5 text-white shadow-[0_8px_20px_-8px_rgba(248,41,10,0.6)]">
                    <span className="font-instrument text-[26px] leading-none">{pack.pct}%</span>
                    <span className="font-inter text-[9px] font-bold uppercase tracking-[0.2em]">off</span>
                </div>

                <div className="flex items-end gap-2 pt-7">
                    {pack.items.map((it, i) => (
                        <div key={i} className="flex flex-1 flex-col items-center">
                            <img
                                src={asset("/assets/products/" + it.image)}
                                alt={`${it.name} ${it.colour}`}
                                loading="lazy"
                                decoding="async"
                                className="h-16 w-full rounded-xl object-contain"
                            />
                            <span className="mt-1 text-center font-inter text-[9px] font-semibold uppercase tracking-[0.1em] text-[#1a1a1a]/55">
                                {it.name}
                                <br />
                                {it.colour}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="h-[3px] w-full" style={{ background: RED }} />

            <div className="flex flex-1 flex-col px-6 pb-6 pt-5">
                <h3 className="font-instrument text-[28px] leading-none text-[#1a1a1a]">{pack.name}</h3>
                <p className="mt-1.5 font-inter text-[13px] text-[#1a1a1a]/55">{pack.tagline}</p>

                {/* Benefit line — directly tells the shopper WHY the pack wins. */}
                <p className="mt-4 font-inter text-[13px] font-semibold text-[#1a1a1a]">
                    {pack.best ? (
                        <>
                            <span className="text-[#F8290A]">{pack.pct}% off</span> the whole squad, a deeper cut than building your own.
                        </>
                    ) : (
                        <>
                            <span className="text-[#F8290A]">{pack.pct}% off</span> the pair, no bundle-building needed.
                        </>
                    )}
                </p>

                {/* Price block. */}
                <div className="mt-5 flex items-end justify-between">
                    <div>
                        <div className="flex items-baseline gap-2">
                            <span className="font-instrument text-[32px] leading-none text-[#1a1a1a]">{inr(pack.price)}</span>
                            <span className="font-inter text-[15px] text-[#1a1a1a]/35 line-through">{inr(pack.mrp)}</span>
                        </div>
                        <p className="mt-1 font-inter text-[12px] font-bold text-[#F8290A]">You save {inr(save)}</p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onAdd}
                    className="brutal mt-5 flex h-12 w-full items-center justify-center gap-1.5 rounded-full font-inter text-[13px] font-bold uppercase tracking-[0.14em] text-white transition hover:brightness-105"
                    style={{ background: RED }}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8"><path d="M12 5v14M5 12h14" /></svg>
                    Add pack to cart
                </button>
            </div>
        </div>
    );
}

export default function PredefinedPacks() {
    const { setQty, notifyAdded } = useCart();

    const addPack = (pack) => {
        setQty(pack.key, 1);
        trackEvent("add_to_cart", {
            currency: "INR",
            value: pack.price,
            items: [{ item_id: pack.key, item_name: pack.name, quantity: 1, item_category: "predefined-pack" }],
        });
        notifyAdded(pack.name, pack.items.length);
    };

    return (
        <section id="ready-packs" className="relative z-10 w-full px-6 pb-4 pt-14 md:px-12 md:pt-20">
            <div className="mx-auto max-w-7xl">
                <h2 className="font-instrument text-[clamp(40px,7vw,84px)] leading-[0.9] text-[#1a1a1a]">
                    Ready-made packs, <span className="text-shimmer">bigger savings</span>.
                </h2>

                <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
                    {PACKS.map((pack) => (
                        <PackCard key={pack.key} pack={pack} onAdd={() => addPack(pack)} />
                    ))}
                </div>
            </div>
        </section>
    );
}
