import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/* Per-route <title> + meta updates for SPA navigation. The static tags in
   public/index.html cover the first paint (what non-JS crawlers see); this
   keeps them correct as the user/Googlebot navigates between routes. */

const SITE = "https://upyourplay.in";

const DEFAULT = {
    title: "Up Your Play · Premium Water Guns & Gel Blasters in India",
    description:
        "Up Your Play makes premium, precision-engineered water guns and gel blasters in India, built for year-round play: gardening, pool parties, water fights and backyard battles.",
};

const META = {
    "/": DEFAULT,
    "/about": {
        title: "About Up Your Play · Made in India",
        description:
            "The story behind Up Your Play: engineering premium water guns and gel blasters in India for players who love precision, power and play.",
    },
    "/faq": {
        title: "FAQ · Up Your Play",
        description:
            "Answers about Up Your Play water guns and gel blasters: safety, shipping across India, payments, returns, refills and order tracking.",
    },
    "/contact": {
        title: "Contact Up Your Play",
        description:
            "Get in touch with Up Your Play for product help, orders, returns, grievances or partnership enquiries.",
    },
    "/track": {
        title: "Track Your Order · Up Your Play",
        description:
            "Track your Up Your Play order. Enter your tracking number, or use the live link we send by email, SMS and WhatsApp.",
    },
    "/thank-you": {
        title: "Order Confirmed · Up Your Play",
        description: "Your Up Your Play order is confirmed. Thank you for your order.",
        noindex: true, // transactional page — keep it out of search
    },
    "/replace": {
        title: "Request a Replacement · Up Your Play",
        description:
            "Start a replacement for your Up Your Play order. Replacements only, no refunds, within 3 days of delivery for damaged, faulty or wrong items. A full unboxing video is needed.",
    },
    "/careers": {
        title: "Careers at Up Your Play · Come Make a Splash",
        description:
            "Help build India's most-loved water blaster brand. Join the Up Your Play team across design, engineering, operations, growth and more.",
    },
    "/returns": {
        title: "Returns & Shipping · Up Your Play",
        description:
            "Up Your Play replacement and shipping policy for orders across India. Replacements only, no cash refunds, no repairs, within 3 days of delivery.",
    },
    "/privacy": {
        title: "Privacy Policy · Up Your Play",
        description:
            "How Up Your Play collects, uses and protects your personal data, in line with India's DPDP Act and IT rules.",
    },
    "/terms": {
        title: "Terms & Conditions · Up Your Play",
        description:
            "The terms governing use of the Up Your Play website and purchase of our products under Indian law.",
    },
    "/product/mp5k": {
        title: "MP5K Water Gun · Electric, 300ml Tank, No Pumping · Up Your Play",
        description:
            "The Up Your Play MP5K: an electric water gun with a 300ml tank, built for long range and non-stop soaking. No pumping needed.",
    },
    "/product/m416": {
        title: "M416 · Long-Range Water Gun · Up Your Play",
        description:
            "The Up Your Play M416: long-range, drum-mag, precision water gun built for backyard dominance.",
    },
    "/product/crimson": {
        title: "Crimson Blaster · Fast Gel Blaster · Up Your Play",
        description:
            "The Up Your Play Crimson Blaster: a fast, tactical gel blaster for quick outdoor play.",
    },
    "/coming-soon": {
        title: "Coming Soon · Up Your Play",
        description: "Something new from Up Your Play is charging up. Get early access.",
    },
};

function upsertMeta(attr, key, content) {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
    }
    el.setAttribute("content", content);
}

function upsertCanonical(href) {
    let el = document.head.querySelector('link[rel="canonical"]');
    if (!el) {
        el = document.createElement("link");
        el.setAttribute("rel", "canonical");
        document.head.appendChild(el);
    }
    el.setAttribute("href", href);
}

export default function RouteSeo() {
    const { pathname } = useLocation();

    useEffect(() => {
        const m = META[pathname] || DEFAULT;
        const url = SITE + (pathname === "/" ? "/" : pathname);

        document.title = m.title;
        upsertMeta("name", "description", m.description);
        upsertMeta("property", "og:title", m.title);
        upsertMeta("property", "og:description", m.description);
        upsertMeta("property", "og:url", url);
        upsertMeta("name", "twitter:title", m.title);
        upsertMeta("name", "twitter:description", m.description);
        upsertMeta("name", "robots", m.noindex ? "noindex, nofollow" : "index, follow");
        upsertCanonical(url);
    }, [pathname]);

    return null;
}
