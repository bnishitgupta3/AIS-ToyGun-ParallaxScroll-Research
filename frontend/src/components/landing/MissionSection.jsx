import { useRef, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* Funky statement — warm festival palette (yellow/orange/red) plus a single
   water-blue accent, the closing word runs the animated gradient shimmer.
   Deliberately warm-dominant so it reads as summer/Holi, not a rainbow. */
/* Brand red + yellow, alternating for rhythm. On this dark section the deep
   brand red (#F8290A) would disappear, so the reds here are the brighter brand
   red (#F8290A) and the yellow is the brand yellow (#F8F31A); "engineering." is
   a solid brand yellow rather than the shimmer (the shimmer is tuned for the
   light pages and reads too dark here). */
const WORDS = [
    { text: "However" },
    { text: "you", color: "#F8F31A" },
    { text: "play," },
    { text: "every", color: "#F8290A" },
    { text: "splash", color: "#F8F31A" },
    { text: "deserves" },
    { text: "serious", color: "#F8290A" },
    { text: "engineering.", color: "#F8F31A" },
];

/* Year-round use cases, shown as scannable tags. Holi is just one of many;
   the accent tag invites people to find their own. */
const USE_CASES = ["Water fights", "Garden duty", "Bike wash", "Cool off the dog", "Pool days", "Holi mornings"];

/* Alternating brand red / yellow so the stat row reads as a vibrant set. */
const STAT_COLORS = ["#F8F31A", "#F8290A", "#F8F31A", "#F8290A"];
const STATS = [
    { value: "10 m", label: "Max Range" },
    { value: "3-4 hrs", label: "Play Time" },
    { value: "2×", label: "More Capacity" },
    { value: "100%", label: "Electric Drive" },
];

export default function MissionSection({ missionRef }) {
    const innerRef = useRef(null);

    useEffect(() => {
        const ctx = gsap.context(() => {
            gsap.fromTo(
                ".mission-word",
                { opacity: 0, y: 28 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.55,
                    stagger: 0.06,
                    ease: "power2.out",
                    scrollTrigger: {
                        trigger: missionRef.current,
                        start: "top 70%",
                        end: "top 20%",
                        toggleActions: "play none none reverse",
                    },
                },
            );

            gsap.fromTo(
                ".mission-stat",
                { opacity: 0, x: -24 },
                {
                    opacity: 1,
                    x: 0,
                    duration: 0.6,
                    stagger: 0.1,
                    ease: "power2.out",
                    scrollTrigger: {
                        trigger: missionRef.current,
                        start: "top 50%",
                        toggleActions: "play none none reverse",
                    },
                },
            );
        }, innerRef);

        return () => ctx.revert();
    }, [missionRef]);

    return (
        <section
            ref={missionRef}
            id="mission"
            className="relative z-10 w-full bg-zinc-950 px-6 py-20 md:px-20 md:py-28"
        >
            <div ref={innerRef} className="mx-auto max-w-6xl">
                <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
                    {WORDS.map(({ text, color, shimmer }, i) => (
                        <span
                            key={i}
                            className={`mission-word font-display inline-block text-[clamp(36px,6vw,88px)] leading-[1.0] ${
                                shimmer ? "text-shimmer" : color ? "" : "text-white"
                            }`}
                            style={{ opacity: 0, ...(color ? { color } : {}) }}
                        >
                            {text}
                        </span>
                    ))}
                </div>

                <div className="mt-9 flex flex-wrap items-center gap-2.5">
                    {USE_CASES.map((use) => (
                        <span
                            key={use}
                            className="rounded-full border border-zinc-700 px-4 py-1.5 font-inter text-[13px] text-zinc-300"
                        >
                            {use}
                        </span>
                    ))}
                    <span
                        className="rounded-full border px-4 py-1.5 font-inter text-[13px] font-semibold"
                        style={{ borderColor: "#F8290A", color: "#F8290A" }}
                    >
                        Wherever you imagine
                    </span>
                </div>
                <p className="mt-6 max-w-[46ch] font-inter text-[14px] leading-relaxed text-zinc-500">
                    Point it wherever water helps, then reimagine the rest.
                </p>

                <div className="mt-14 grid grid-cols-2 gap-8 border-t border-zinc-800 pt-12 md:grid-cols-4">
                    {STATS.map((stat, i) => (
                        <div key={stat.label} className="mission-stat" style={{ opacity: 0 }}>
                            <div
                                className="font-display text-5xl"
                                style={{ color: STAT_COLORS[i % STAT_COLORS.length] }}
                            >
                                {stat.value}
                            </div>
                            <div className="mt-2 font-mono-tactical text-[11px] uppercase tracking-[0.3em] text-zinc-500">
                                {stat.label}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
