import { useCart } from "@/lib/cart";
import { asset } from "@/lib/asset";
import { trackEvent } from "@/lib/analytics";

/* ── Ready-made packs ──
   Two pre-defined bundle packs above the custom Build Your Squad builder. Each
   is its OWN Shopify SKU (discount baked into the price). BOTH cards are dark;
   the Squad 4-Pack is the hero — a yellow "Best value" ribbon, yellow accents
   and ~1.2x wider — so it still clearly wins. Copy is plain so the benefit
   (who it's for + rupees per blaster) reads instantly. */

const RED = "#F8290A";
const YELLOW = "#F8F31A"; // brand highlight — marks the hero pack
const inr = (n) => "₹" + Number(Math.round(n)).toLocaleString("en-IN");

const PACKS = [
    {
        key: "/pack/duo",
        name: "Duo Pack",
        who: "For 2 players",
        line: "One each for you and a friend.",
        pct: 10,
        price: 2338,
        was: 2598, // the 2 sale prices added up
        items: [
            { name: "MP5K", colour: "Black", image: "mp5k.jpg" },
            { name: "M416", colour: "Blue", image: "m416-blue.jpg" },
        ],
    },
    {
        key: "/pack/squad4",
        name: "Squad 4-Pack",
        who: "For the whole gang",
        line: "Enough for the whole crew to play at once.",
        pct: 15,
        price: 4417,
        was: 5196,
        best: true,
        items: [
            { name: "MP5K", colour: "Black", image: "mp5k.jpg" },
            { name: "MP5K", colour: "Blue", image: "mp5k-blue.jpg" },
            { name: "M416", colour: "Black", image: "m416.jpg" },
            { name: "M416", colour: "Blue", image: "m416-blue.jpg" },
        ],
    },
];

function PackCard({ pack, onAdd }) {
    const save = pack.was - pack.price;
    const perBlaster = Math.round(pack.price / pack.items.length);
    const best = pack.best;
    const accent = best ? YELLOW : RED; // the 4-Pack signs itself in brand yellow

    return (
        <div className="relative flex flex-col overflow-hidden rounded-3xl bg-[#18181b] text-white shadow-[0_30px_80px_-34px_rgba(0,0,0,0.6)]">
            {/* Bold top ribbon on the hero pack — brand yellow, hard to miss. */}
            {best && (
                <div
                    className="flex items-center justify-center gap-1.5 py-2.5 font-inter text-[12px] font-extrabold uppercase tracking-[0.22em] text-[#1a1a1a]"
                    style={{ background: YELLOW }}
                >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
                    </svg>
                    Best value
                </div>
            )}

            {/* The exact blasters inside (light panel so the guns read on the dark card). */}
            <div className="relative bg-[#f1f0ed] px-5 pb-4 pt-5">
                <span
                    className="absolute right-4 top-4 z-10 rounded-full px-3 py-1.5 font-inter text-[13px] font-extrabold uppercase tracking-[0.08em] text-white"
                    style={{ background: RED }}
                >
                    Save {pack.pct}%
                </span>
                <div className={`flex items-end gap-2 ${best ? "pt-9" : "pt-7"}`}>
                    {pack.items.map((it, i) => (
                        <div key={i} className="flex flex-1 flex-col items-center">
                            <img
                                src={asset("/assets/products/" + it.image)}
                                alt={`${it.name} ${it.colour}`}
                                loading="lazy"
                                decoding="async"
                                className={`w-full rounded-xl object-contain ${best ? "h-20" : "h-16"}`}
                            />
                            <span className="mt-1 text-center font-inter text-[9px] font-semibold uppercase tracking-[0.08em] text-[#1a1a1a]/55">
                                {it.name}
                                <br />
                                {it.colour}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="h-[3px] w-full" style={{ background: accent }} />

            <div className="flex flex-1 flex-col px-6 pb-6 pt-5">
                <span className="font-inter text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>
                    {pack.who}
                </span>
                <h3 className={`font-instrument mt-1 leading-none ${best ? "text-[clamp(32px,4vw,40px)]" : "text-[30px]"}`}>
                    {pack.name}
                </h3>
                <p className={`mt-2 font-inter text-white/75 ${best ? "text-[15px]" : "text-[14px]"}`}>
                    {pack.line}
                </p>
                <p className="mt-1 font-inter text-[13px] font-semibold text-white/90">
                    Just {inr(perBlaster)} per blaster{best ? ", our lowest" : ""}.
                </p>

                <div className="mt-auto pt-6">
                    <div className="flex items-baseline gap-2">
                        <span className={`font-instrument leading-none ${best ? "text-[clamp(36px,4.5vw,44px)]" : "text-[32px]"}`}>
                            {inr(pack.price)}
                        </span>
                        <span className="font-inter text-[15px] text-white/40 line-through">{inr(pack.was)}</span>
                    </div>
                    <p className="mt-1 font-inter text-[13px] font-bold" style={{ color: accent }}>
                        You save {inr(save)}
                    </p>

                    <button
                        type="button"
                        onClick={onAdd}
                        className={`brutal mt-4 flex w-full items-center justify-center gap-1.5 rounded-full font-inter font-bold uppercase tracking-[0.14em] text-white transition hover:brightness-105 ${best ? "h-14 text-[14px]" : "h-12 text-[13px]"}`}
                        style={{ background: RED }}
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8"><path d="M12 5v14M5 12h14" /></svg>
                        Add to cart
                    </button>
                </div>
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
                    Pick a pack, <span className="text-shimmer">pay less</span>.
                </h2>

                {/* Squad 4-Pack column is ~1.2x the Duo so the hero pack is clearly bigger. */}
                <div className="mt-10 grid grid-cols-1 items-stretch gap-6 md:grid-cols-[1fr_1.2fr]">
                    {PACKS.map((pack) => (
                        <PackCard key={pack.key} pack={pack} onAdd={() => addPack(pack)} />
                    ))}
                </div>
            </div>
        </section>
    );
}
