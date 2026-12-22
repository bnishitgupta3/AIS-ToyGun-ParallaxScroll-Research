import { useEffect } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, PackageSearch, CheckCircle2, Truck } from "lucide-react";
import LandingNav from "@/components/landing/LandingNav";
import LandingFooter from "@/components/landing/LandingFooter";

/* ── Request a replacement (self-serve) ──
   Replacements only, no cash refunds, no repairs, within 3 days of delivery,
   and a full unboxing video is required. The actual returns engine is
   Eshopbox's branded self-service portal (Eshopbox enforces the window +
   exchange-only resolution, set under Settings > Customer Portal > Manage your
   return policy — keep it set to 3 days to match this page). This page is the
   branded entry point that hands the shopper to that portal, same pattern as
   /track.

   RETURNS_URL: the Eshopbox returns/exchange portal. Defaults to the branded
   customer portal (which also handles tracking); confirm the exact returns URL
   in Eshopbox and update here if it differs. */

const RETURNS_URL = "https://track.upyourplay.in";

const STEPS = [
    { icon: PackageSearch, title: "Look up your order", text: "Enter your Order ID and mobile number to see what you bought." },
    { icon: RefreshCw, title: "Pick the item and reason", text: "Choose the blaster, tell us what went wrong, and add your unboxing video and clear photos." },
    { icon: CheckCircle2, title: "We check and approve", text: "We review your request, usually within a day." },
    { icon: Truck, title: "Pickup and replacement", text: "We arrange a free pickup and ship your replacement with fresh tracking." },
];

export default function ReplacePage() {
    // Braces required — an implicit return hands scrollTo()'s value back as the
    // effect cleanup, which crashes on some mobiles (see no-implicit-return rule).
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    return (
        <div className="dot-grid relative min-h-screen overflow-x-hidden text-[#1a1a1a]">
            <LandingNav />

            <main className="mx-auto max-w-4xl px-6 pb-24 pt-36 sm:px-8 md:pt-44">
                {/* ── Hero ── */}
                <div className="reveal-up max-w-2xl">
                    <h1 className="font-instrument text-[clamp(40px,7vw,76px)] leading-[0.95] tracking-tight text-[#1a1a1a]">
                        Need a replacement?
                    </h1>
                    <p className="mt-5 max-w-xl font-inter text-[15px] leading-relaxed text-[#1a1a1a]/65 sm:text-[17px]">
                        If your blaster reached you damaged, faulty, or the wrong item,
                        we will replace it. We do replacements only, not cash refunds,
                        and we do not repair products. Raise a request within 3 days of
                        delivery, and keep your unboxing video ready.
                    </p>
                </div>

                {/* ── Start CTA → Eshopbox returns portal ── */}
                <div className="reveal-up mt-12 rounded-3xl border border-black/10 bg-white/70 p-6 backdrop-blur-sm sm:p-8">
                    <div className="flex items-center gap-3">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F8290A]/10 text-[#F8290A]">
                            <RefreshCw size={20} strokeWidth={2} />
                        </span>
                        <div>
                            <h2 className="font-instrument text-[22px] leading-tight text-[#1a1a1a]">
                                Start a replacement
                            </h2>
                            <p className="font-inter text-[13px] text-[#1a1a1a]/55">
                                Look up your order and raise a request in a couple of taps.
                            </p>
                        </div>
                    </div>
                    <a
                        href={RETURNS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-[#F8290A] px-7 py-3 font-inter text-[13px] font-semibold uppercase tracking-[0.15em] text-white shadow-[inset_0_-4px_4px_rgba(255,255,255,0.39)] transition-all hover:brightness-110"
                    >
                        Start a replacement
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                            <path d="M5 12h14M13 5l7 7-7 7" />
                        </svg>
                    </a>
                </div>

                {/* ── How it works ── */}
                <div className="reveal-up mt-10">
                    <h3 className="font-instrument text-[24px] leading-tight text-[#1a1a1a]">How it works</h3>
                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        {STEPS.map(({ icon: Icon, title, text }, i) => (
                            <div
                                key={title}
                                className="rounded-2xl border border-black/10 bg-white/55 p-5 backdrop-blur-sm"
                            >
                                <div className="flex items-center gap-3">
                                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F8290A]/10 text-[#F8290A]">
                                        <Icon size={18} strokeWidth={2} />
                                    </span>
                                    <span className="font-inter text-[11px] font-semibold uppercase tracking-[0.3em] text-[#1a1a1a]/40">
                                        Step {i + 1}
                                    </span>
                                </div>
                                <h4 className="font-instrument mt-3 text-[18px] leading-tight text-[#1a1a1a]">
                                    {title}
                                </h4>
                                <p className="mt-1 font-inter text-[13px] leading-relaxed text-[#1a1a1a]/55">
                                    {text}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ── Eligibility + help ── */}
                <div className="reveal-up mt-6 rounded-2xl border border-black/10 bg-white/55 p-6 font-inter text-[14px] leading-relaxed text-[#1a1a1a]/65 backdrop-blur-sm">
                    <p>
                        <span className="font-semibold text-[#1a1a1a]">Good to know:</span>{" "}
                        replacements are for items that reached you damaged, faulty, or
                        wrong. Raise your request within 3 days of delivery. The item
                        must be unused and in its original box with all accessories, and
                        you must share a full unboxing video (start filming before you
                        open the sealed package). We do replacements only, no cash refunds
                        and no repairs. Used gel beads and refills are not eligible unless
                        they were faulty on arrival. Full details are on our{" "}
                        <Link to="/returns" className="font-semibold text-[#F8290A] underline underline-offset-2">
                            Returns &amp; Shipping
                        </Link>{" "}
                        page.
                    </p>
                    <p className="mt-3">
                        Stuck, or past the window? Email{" "}
                        <a
                            href="mailto:hello@upyourplay.in?subject=Replacement%20help"
                            className="font-semibold text-[#F8290A] underline underline-offset-2"
                        >
                            hello@upyourplay.in
                        </a>{" "}
                        with your order ID, your unboxing video and clear photos of the
                        problem, and we will help.
                    </p>
                </div>
            </main>

            <LandingFooter />
        </div>
    );
}
