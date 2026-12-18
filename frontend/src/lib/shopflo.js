/* ── Shopflo headless checkout handoff (Token API + in-page overlay) ──
   Flow (validated against Shopflo's V2 Token API, 2026-10-23):
     1. get an sf_session_id — from the Shopflo bridge SDK when it is on the page
        (index.html loads bridge.shopflo.com), else a self-minted UUID (~30 min)
     2. POST the cart STRUCTURE + session id to our serverless endpoint
        (AWS Lambda checkout/lambda.mjs), which holds the SECRET api key and calls
        Shopflo's Token API to mint a checkout_url
     3. open that checkout_url in Shopflo's in-page OVERLAY via the bridge SDK
        (window.Shopflo.openFloCheckout). If the SDK isn't present, hand the
        caller a { redirectUrl } so it falls back to a full-page redirect.
   After payment Shopflo returns to /thank-you?order_id=..&checkout_id=..; on
   exit/back it returns to our home. No secret ever touches the browser.

   Config: REACT_APP_SHOPFLO_CHECKOUT_ENDPOINT = the deployed checkout endpoint
   URL (an AWS Lambda Function URL).
   Switch on with REACT_APP_CHECKOUT_PROVIDER=shopflo. Until the endpoint is set,
   this throws a friendly, catchable Error so the cart shows the message. */

import { PRODUCT_LOOKUP } from "@/lib/cart";

// Checkout endpoint resolver. The checkout API runs on AWS Lambda Function URLs,
// one per environment; resolved at call time so it reads the live host.
// Precedence:
//   1. REACT_APP_SHOPFLO_CHECKOUT_ENDPOINT build env  — prod deploy sets this.
//   2. Cloudflare preview (*.workers.dev) + local dev  — the preview Lambda (us-east-1).
//   3. Everything else (prod upyourplay.in)            — the prod Lambda (ap-south-1).
const PREVIEW_LAMBDA = "https://doefelwugi3ikb34itzoknxdhq0qfllb.lambda-url.us-east-1.on.aws/";
const PROD_LAMBDA = "https://ga3cr7rkculakq5w2tilfminyq0zrwlj.lambda-url.ap-south-1.on.aws/";

function resolveCheckoutEndpoint() {
    if (process.env.REACT_APP_SHOPFLO_CHECKOUT_ENDPOINT) {
        return process.env.REACT_APP_SHOPFLO_CHECKOUT_ENDPOINT;
    }
    const host = typeof window !== "undefined" ? window.location.hostname : "";
    if (host.endsWith(".workers.dev") || host === "localhost" || host === "127.0.0.1") {
        return PREVIEW_LAMBDA;
    }
    return PROD_LAMBDA;
}

const SESSION_KEY = "uyp_sf_session";
const SESSION_TTL_MS = 30 * 60 * 1000; // Shopflo session id is valid ~30 min

function uuid() {
    try {
        if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
    } catch {
        /* fall through to manual */
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

// Session id for Shopflo attribution + the overlay checkout. When the Shopflo
// bridge SDK is on the page (index.html), use ITS session id so Shopflo mints the
// overlay against the same session. Otherwise fall back to a self-minted UUID so
// the redirect path still works (SDK not loaded yet, blocked, or prerender).
function getSessionId() {
    try {
        const sf = typeof window !== "undefined" ? window.Shopflo : null;
        if (sf && typeof sf.getSessionId === "function") {
            const sdkId = sf.getSessionId();
            if (sdkId) return String(sdkId);
        }
    } catch {
        /* SDK not ready — fall through to the self-minted id */
    }
    return getFallbackSessionId();
}

// Self-minted UUID, one per ~30 min window, reused across attempts so Shopflo can
// still aggregate the funnel when the bridge SDK isn't present.
function getFallbackSessionId() {
    try {
        const raw = sessionStorage.getItem(SESSION_KEY);
        if (raw) {
            const s = JSON.parse(raw);
            if (s && s.id && s.at && Date.now() - s.at < SESSION_TTL_MS) return s.id;
        }
    } catch {
        /* storage blocked (private mode) — fall through */
    }
    const id = uuid();
    try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id, at: Date.now() }));
    } catch {
        /* ignore */
    }
    return id;
}

// "/product/mp5k" -> "mp5k"; "/product/mp5k#blue" -> "mp5k-blue" (the
// Worker/checkout-core keys are bare, and colour variants use a "-<colour>" suffix).
const strip = (key) =>
    String(key)
        .replace(/^\/pack\//, "pack-")        // predefined pack -> checkout key "pack-<id>"
        .replace(/^\/product\//, "")
        .replace(/^\//, "")
        .replace(/#(.+)$/, "-$1");

/* Site cart ({ "/product/mp5k": qty, "/bundle/custom-X": qty }) -> the trusted
   lines the Worker expects ([{product,qty} | {bundle:[{product,qty}]}]). Only
   STRUCTURE is sent; the Worker owns prices + the discount. */
function toTrustedCart(items) {
    // Squad-eligible units (loose blasters + dynamic Build-Your-Squad bundles) are
    // collapsed into ONE bundle so the SQUAD code can apply. Predefined PACKS are
    // kept OUT and sent as their own single-SKU lines — their discount is already
    // baked into the pack price, so no code is applied to them.
    const units = {};
    const packLines = [];
    for (const [key, qty] of Object.entries(items || {})) {
        if (qty <= 0) continue;
        const info = PRODUCT_LOOKUP[key];
        if (info && info.pack) {
            packLines.push({ product: strip(key), qty });
            continue;
        }
        if (info && info.bundle && Array.isArray(info.contents)) {
            for (const c of info.contents) {
                const p = strip(c.link);
                units[p] = (units[p] || 0) + c.qty * qty;
            }
        } else {
            const p = strip(key);
            units[p] = (units[p] || 0) + qty;
        }
    }
    const entries = Object.entries(units).filter(([, q]) => q > 0);
    const lines = [];
    // 2+ loose blasters qualify for a squad tier — send them as ONE bundle so the
    // Worker prices the whole group with the matching SQUAD code. A lone blaster
    // goes through as a plain line (no discount).
    const totalUnits = entries.reduce((s, [, q]) => s + q, 0);
    if (totalUnits >= 2) {
        lines.push({ bundle: entries.map(([product, qty]) => ({ product, qty })) });
    } else {
        for (const [product, qty] of entries) lines.push({ product, qty });
    }
    lines.push(...packLines);
    if (!lines.length) throw new Error("Your cart has no items ready for checkout yet.");
    return lines;
}

/* Start a Shopflo checkout for the site cart `items`.
   Returns { handled: true } when the bridge SDK opened the in-page overlay, or
   { redirectUrl } when the SDK isn't present (caller does a full-page redirect). */
export async function startShopfloCheckout(items) {
    const endpoint = resolveCheckoutEndpoint();
    if (!endpoint) {
        throw new Error("Shopflo checkout isn't switched on yet. Please try again shortly.");
    }
    const lines = toTrustedCart(items);
    const sf_session_id = getSessionId();

    let res;
    try {
        res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sf_session_id, lines }),
        });
    } catch (e) {
        throw new Error("Could not reach checkout. Please try again.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data || !data.checkoutUrl) {
        throw new Error((data && data.error) || "Could not start Shopflo checkout. Please try again.");
    }

    // Prefer Shopflo's in-page overlay (iframe) via the bridge SDK; if it isn't
    // on the page, hand the caller a redirect URL so checkout still works.
    try {
        const sf = typeof window !== "undefined" ? window.Shopflo : null;
        if (sf && typeof sf.openFloCheckout === "function") {
            sf.openFloCheckout(data.checkoutUrl);
            return { handled: true };
        }
    } catch {
        /* overlay failed to open — fall back to redirect */
    }
    return { redirectUrl: data.checkoutUrl };
}
