import { useEffect } from "react";

import LandingNav from "@/components/landing/LandingNav";
import LandingFooter from "@/components/landing/LandingFooter";
import GelBlasterInterestForm from "@/components/showcase/GelBlasterInterestForm";

/* Standalone pre-launch page for the Crimson gel blaster: hero + the shared
   interest form. The same <GelBlasterInterestForm> is also embedded inline on
   the Crimson PDP (no redirect), so both capture to the same Formspree source
   (gel-blaster-interest). */

const ACCENT = "#F8290A";

export default function GelBlasterPage() {
    // Block-wrapped so a returned value is never mis-called as cleanup (mobile).
    useEffect(() => { window.scrollTo(0, 0); }, []);

    return (
        <div className="dot-grid relative min-h-screen overflow-x-hidden text-[#1a1a1a]">
            <LandingNav />

            <main className="mx-auto max-w-3xl px-6 pb-24 pt-36 sm:px-8 md:pt-44">
                {/* ── Hero ── */}
                <div className="reveal-up">
                    <span className="font-mono-tactical inline-flex items-center gap-2 self-start rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em]" style={{ borderColor: `${ACCENT}55`, color: ACCENT, background: `${ACCENT}12` }}>
                        Coming soon
                    </span>
                    <h1 className="font-instrument mt-5 text-[clamp(40px,8vw,76px)] leading-[0.95] tracking-tight text-[#1a1a1a]">
                        Our gel blaster
                        <br />
                        <span className="text-[#1a1a1a]/50">is on the way.</span>
                    </h1>
                    <p className="mt-6 max-w-xl font-inter text-[15px] leading-relaxed text-[#1a1a1a]/65 sm:text-[17px]">
                        The Crimson gel blaster is coming soon. Register your interest and we'll
                        give you first access the day it launches, plus a launch-day offer. No spam,
                        just the launch news.
                    </p>
                </div>

                {/* ── Interest form (shared with the Crimson PDP) ── */}
                <GelBlasterInterestForm
                    accent={ACCENT}
                    className="reveal-up mt-12 rounded-3xl border border-black/10 bg-white/70 p-6 backdrop-blur-sm sm:p-8"
                />
            </main>

            <LandingFooter />
        </div>
    );
}
