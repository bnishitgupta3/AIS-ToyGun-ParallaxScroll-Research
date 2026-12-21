import { useState } from "react";
import { Link } from "react-router-dom";
import { postToFormspree, isEmail } from "@/lib/notify";

/* Reusable Crimson gel blaster INTEREST form (name / email / phone / note).
   Submits through the shared Formspree pipe (lib/notify), tagged
   source:"gel-blaster-interest" so every signup lands in one inbox and is
   easy to filter.

   Used in two places with the same code:
     - the standalone /gel-blaster page (hero + this form), and
     - embedded inline on the Crimson PDP coming-soon buy box (no redirect).

   Props:
     accent   brand/product accent for the button, focus ring, links.
     heading  optional title; pass null to hide (e.g. on the PDP where the
              "Launching soon" copy already sits above it).
     subcopy  optional sub-line; pass null to hide.
     className wrapper classes so each caller frames it (card vs inline). */

export default function GelBlasterInterestForm({
    accent = "#F8290A",
    heading = "Register your interest",
    subcopy = "Takes ten seconds. We'll only use this to tell you about the gel blaster.",
    className = "",
}) {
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

    const submitting = status === "submitting";

    const inputCls = (bad) =>
        `w-full rounded-xl border bg-white px-4 py-3 font-inter text-[14px] text-[#1a1a1a] placeholder-[#1a1a1a]/35 outline-none transition-colors disabled:opacity-60 ${bad ? "border-red-400" : "border-black/15"}`;
    // Accent focus ring applied inline (Tailwind arbitrary colours can't be dynamic).
    const onFocusAccent = (e) => { e.currentTarget.style.borderColor = accent; };
    const onBlurReset = (e) => { e.currentTarget.style.borderColor = ""; };

    if (status === "success") {
        return (
            <div className={className}>
                <div className="rounded-2xl border p-6" style={{ borderColor: `${accent}4d`, background: `${accent}10` }}>
                    <div className="font-mono-tactical text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: accent }}>
                        You're on the list
                    </div>
                    <p className="mt-2 font-inter text-[14px] leading-relaxed text-[#1a1a1a]/70">
                        Thanks{form.name ? `, ${form.name}` : ""}. We'll reach out the moment the
                        gel blaster is ready, with early access first.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className={className}>
            {heading && (
                <h2 className="font-instrument text-[26px] leading-tight text-[#1a1a1a]">{heading}</h2>
            )}
            {subcopy && (
                <p className="mt-2 font-inter text-[13px] text-[#1a1a1a]/55">{subcopy}</p>
            )}

            <form onSubmit={handleSubmit} className={`flex flex-col gap-4 ${heading || subcopy ? "mt-6" : ""}`} noValidate>
                <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="w-full flex-1">
                        <input
                            type="text"
                            required
                            value={form.name}
                            onChange={set("name")}
                            placeholder="Your name"
                            disabled={submitting}
                            aria-invalid={fieldErrors.name ? "true" : undefined}
                            className={inputCls(fieldErrors.name)}
                            onFocus={onFocusAccent}
                            onBlur={onBlurReset}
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
                            disabled={submitting}
                            aria-invalid={fieldErrors.email ? "true" : undefined}
                            className={inputCls(fieldErrors.email)}
                            onFocus={onFocusAccent}
                            onBlur={onBlurReset}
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
                    disabled={submitting}
                    className={inputCls(false)}
                    onFocus={onFocusAccent}
                    onBlur={onBlurReset}
                />
                <textarea
                    rows={4}
                    value={form.message}
                    onChange={set("message")}
                    placeholder="What would make the perfect gel blaster for you? (optional)"
                    disabled={submitting}
                    className={`${inputCls(false)} resize-none`}
                    onFocus={onFocusAccent}
                    onBlur={onBlurReset}
                />
                {status === "error" && (
                    <p className="font-inter text-[13px] text-red-500">{errorMsg}</p>
                )}
                <button
                    type="submit"
                    disabled={submitting}
                    className="group relative inline-flex items-center justify-center gap-2 self-start overflow-hidden rounded-full px-7 py-3 font-inter text-[13px] font-semibold uppercase tracking-[0.15em] text-white shadow-[inset_0_-4px_4px_rgba(255,255,255,0.39)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
                    style={{ background: accent }}
                >
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-[10%] top-[1px] h-4 w-[80%] rounded-[12px] bg-gradient-to-b from-white/55 to-transparent transition-transform duration-200 group-hover:scale-x-105"
                    />
                    <span className="relative">
                        {submitting ? "Sending…" : "Register interest"}
                    </span>
                </button>
                <p className="font-inter text-[11px] leading-snug text-[#1a1a1a]/45">
                    By registering, you agree to our{" "}
                    <Link to="/privacy" className="underline underline-offset-2" style={{ color: accent }}>
                        Privacy Policy
                    </Link>
                    .
                </p>
            </form>
        </div>
    );
}
