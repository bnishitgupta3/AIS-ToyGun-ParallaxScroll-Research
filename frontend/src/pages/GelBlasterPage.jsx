import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import LandingNav from "@/components/landing/LandingNav";
import LandingFooter from "@/components/landing/LandingFooter";
import { postToFormspree, isEmail } from "@/lib/notify";

/* Gel blaster INTEREST form.
   Pre-launch demand capture for the Crimson gel blaster. Submits through the
   same Formspree pipe as every other form (see lib/notify), tagged
   source:"gel-blaster-interest" so these land in the same inbox and are easy to
   filter. Richer than the email-only NotifyMe: name, email, phone and a note. */

const ACCENT = "#F8290A";

export default function GelBlasterPage() {
    // Block-wrapped so a returned value is never mis-called as cleanup (mobile).
    useEffect(() => { window.scrollTo(0, 0); }, []);

    const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
    const [fieldErrors, setFieldErrors] = useState({});
    const [status, setStatus] = useState("idle"); // idle | submitting | success | error
    const [errorMsg, setErrorMsg] = useState("");

    const set = (k) => (e) => {
        setForm((f) => ({ ...f, [k]: e.target.value }));
        setFieldErrors((fe) => (fe[k] ? { ...fe, [k]: "" } : fe));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (status === "submitting") return;
        const errs = {};
        if (!form.name.trim()) errs.name = "Please enter your name.";
        if (!isEmail(form.email)) errs.email = "Please enter a valid email address.";
        if (Object.keys(errs).length) {
            setFieldErrors(errs);
            return;
        }
        setFieldErrors({});
        setStatus("submitting");
        setErrorMsg("");
        try {
            await postToFormspree({
                name: form.name,
                email: form.email,
                phone: form.phone,
                message: form.message,
                product: "Crimson Gel Blaster",
                source: "gel-blaster-interest",
            });
            setStatus("success");
        } catch (err) {
            setErrorMsg(err.message || "Network error. Please try again.");
            setStatus("error");
        }
    };

    const inputCls = (bad) =>
        `w-full rounded-xl border bg-white/70 px-4 py-3 font-inter text-[14px] text-[#1a1a1a] placeholder-[#1a1a1a]/35 outline-none transition-colors focus:border-[#F8290A] disabled:opacity-60 ${bad ? "border-red-400" : "border-black/15"}`;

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
                        The Crimson gel blaster is in the works. Register your interest and we'll
                        give you first access the day it drops, plus a launch-day offer. No spam,
                        just the drop.
                    </p>
                </div>

                {/* ── Interest form ── */}
                <div className="reveal-up mt-12 rounded-3xl border border-black/10 bg-white/70 p-6 backdrop-blur-sm sm:p-8">
                    {status === "success" ? (
                        <div className="rounded-2xl border border-[#F8290A]/30 bg-[#F8290A]/[0.06] p-6">
                            <div className="font-mono-tactical text-[11px] font-bold uppercase tracking-[0.3em] text-[#F8290A]">
                                You're on the list
                            </div>
                            <p className="mt-2 font-inter text-[14px] leading-relaxed text-[#1a1a1a]/70">
                                Thanks{form.name ? `, ${form.name}` : ""}. We'll reach out the moment the
                                gel blaster is ready, with early access first.
                            </p>
                        </div>
                    ) : (
                        <>
                            <h2 className="font-instrument text-[26px] leading-tight text-[#1a1a1a]">
                                Register your interest
                            </h2>
                            <p className="mt-2 font-inter text-[13px] text-[#1a1a1a]/55">
                                Takes ten seconds. We'll only use this to tell you about the gel blaster.
                            </p>

                            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4" noValidate>
                                <div className="flex flex-col gap-4 sm:flex-row">
                                    <div className="w-full flex-1">
                                        <input
                                            type="text"
                                            required
                                            value={form.name}
                                            onChange={set("name")}
                                            placeholder="Your name"
                                            disabled={status === "submitting"}
                                            aria-invalid={fieldErrors.name ? "true" : undefined}
                                            className={inputCls(fieldErrors.name)}
                                        />
                                        {fieldErrors.name && (
                                            <p className="mt-1 font-inter text-[12px] text-red-500">{fieldErrors.name}</p>
                                        )}
                                    </div>
                                    <div className="w-full flex-1">
                                        <input
                                            type="email"
                                            required
                                            value={form.email}
                                            onChange={set("email")}
                                            placeholder="you@email.com"
                                            disabled={status === "submitting"}
                                            aria-invalid={fieldErrors.email ? "true" : undefined}
                                            className={inputCls(fieldErrors.email)}
                                        />
                                        {fieldErrors.email && (
                                            <p className="mt-1 font-inter text-[12px] text-red-500">{fieldErrors.email}</p>
                                        )}
                                    </div>
                                </div>
                                <input
                                    type="tel"
                                    value={form.phone}
                                    onChange={set("phone")}
                                    placeholder="Phone (optional, for WhatsApp updates)"
                                    disabled={status === "submitting"}
                                    className={inputCls(false)}
                                />
                                <textarea
                                    rows={4}
                                    value={form.message}
                                    onChange={set("message")}
                                    placeholder="What would make the perfect gel blaster for you? (optional)"
                                    disabled={status === "submitting"}
                                    className={`${inputCls(false)} resize-none`}
                                />
                                {status === "error" && (
                                    <p className="font-inter text-[13px] text-red-500">{errorMsg}</p>
                                )}
                                <button
                                    type="submit"
                                    disabled={status === "submitting"}
                                    className="group relative inline-flex items-center justify-center gap-2 self-start overflow-hidden rounded-full bg-[#F8290A] px-7 py-3 font-inter text-[13px] font-semibold uppercase tracking-[0.15em] text-white shadow-[inset_0_-4px_4px_rgba(255,255,255,0.39)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute left-[10%] top-[1px] h-4 w-[80%] rounded-[12px] bg-gradient-to-b from-[#FFD9B8] to-transparent transition-transform duration-200 group-hover:scale-x-105"
                                    />
                                    <span className="relative">
                                        {status === "submitting" ? "Sending…" : "Register interest"}
                                    </span>
                                </button>
                                <p className="font-inter text-[11px] leading-snug text-[#1a1a1a]/45">
                                    By registering, you agree to our{" "}
                                    <Link to="/privacy" className="text-[#F8290A] underline underline-offset-2">
                                        Privacy Policy
                                    </Link>
                                    .
                                </p>
                            </form>
                        </>
                    )}
                </div>
            </main>

            <LandingFooter />
        </div>
    );
}
