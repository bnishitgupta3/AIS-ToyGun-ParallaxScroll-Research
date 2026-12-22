/* ── Product detail content for the D2C product pages (PDP) ──
   The shoppable facts (name, price, mrp, accent, specs, comingSoon) live with
   the shared PRODUCTS data in ArsenalSection. This module adds only the long-
   form PDP content: gallery images, overview copy, highlights, box contents and
   FAQ, keyed by the product link.

   SHOPIFY-READY: when the headless Storefront API is wired, the marketing copy
   can stay here (it is content, not catalogue data) while price/variants/stock
   come from Shopify. Gallery image paths would be replaced by Shopify CDN URLs. */

export const PRODUCT_DETAILS = {
    "/product/mp5k": {
        // Gallery = the two studio photos + the transparent cutout (a clean
        // floating hero shot on the light gallery panel).
        gallery: ["mp5k.jpg", "mp5k-blue.jpg", "cutout/mp5k.webp"],
        // Field-test clip (both colourways), shown in the gallery for black + blue.
        video: "mp5k-field.mp4",
        overview:
            "The MP5K is a fully electric water blaster built for water fights, garden duty and every sunny day. No pumping needed. Fill the 300ml tank, pull the trigger, and it shoots a non-stop stream that soaks targets up to 10 metres away.",
        highlights: [
            { icon: "bolt", title: "No pumping", text: "Fully electric. Pull the trigger and soak, that is it." },
            { icon: "drum", title: "300ml tank", text: "A big tank for long bursts between refills." },
            { icon: "target", title: "8 to 10m range", text: "Reaches across the lawn, the pool or the rooftop." },
            { icon: "battery", title: "Rechargeable 3.7V 500mAh", text: "3 to 4 hours of play per charge, topped up over USB." },
        ],
        whatsInBox: ["MP5K water blaster", "300ml tank", "USB charging cable", "Quick-start guide"],
        faq: [
            { q: "Does it need pumping?", a: "No. It is fully electric with a built-in rechargeable battery, charged over USB. Just pull the trigger." },
            { q: "How far does it shoot?", a: "Roughly 8 to 10 metres, depending on the fill level and the angle you hold it at." },
            { q: "Is it safe for kids?", a: "Recommended for ages 3+ with adult supervision. It fires water only." },
            { q: "How long does one charge last?", a: "About 3 to 4 hours of active play on a full charge." },
        ],
    },
    "/product/m416": {
        gallery: ["m416.jpg", "m416-blue.jpg", "cutout/m416.webp"],
        // Field-test clip (both colourways), shown in the gallery for black + blue.
        video: "m416-field.mp4",
        overview:
            "The M416 is a fast-firing electric water blaster made for backyard battles, pool days and long sunny afternoons. No pumping, just pull and hold. It keeps the water coming so you can soak the whole crew, all year round.",
        highlights: [
            { icon: "bolt", title: "Electric, fast fire", text: "No pumping. Pull and hold to keep firing." },
            { icon: "drum", title: "300ml tank", text: "A big tank means fewer refills." },
            { icon: "target", title: "8 to 10m range", text: "Plenty of reach for lawns, terraces and pool decks." },
            { icon: "battery", title: "Rechargeable 3.7V 500mAh", text: "3 to 4 hours of play per charge, USB rechargeable." },
        ],
        whatsInBox: ["M416 blaster", "300ml tank", "USB charging cable", "Quick-start guide"],
        faq: [
            { q: "Do I need to pump it?", a: "No. It is fully electric and needs no pumping. It has a rechargeable battery charged over USB." },
            { q: "How far does it shoot?", a: "Around 8 to 10 metres depending on fill and angle." },
            { q: "What age is it for?", a: "Best for ages 3+ with adult supervision. Water only." },
            { q: "Can I use it in a pool?", a: "Yes, refill straight from the pool and keep firing. Dry the battery compartment after play." },
        ],
    },
    "/product/crimson": {
        gallery: ["crimson.jpg", "crimson-hover.jpg", "cutout/crimson.webp"],
        overview:
            "The Crimson Blaster is our fast gel blaster, built for squad play. It is electric, reaches 18 metres, and fires up to 11 shots a second. Launching soon. Join the waitlist to be first in line.",
        highlights: [
            { icon: "bolt", title: "Fast shots", text: "Electric gel blaster tuned for fast, flat shots." },
            { icon: "target", title: "18m range", text: "Long reach for open-ground play." },
            { icon: "drum", title: "11 shots / sec", text: "Fast fire to keep the other squad pinned." },
            { icon: "battery", title: "50 min battery", text: "Rechargeable pack for longer matches." },
        ],
        whatsInBox: ["Crimson gel blaster", "Gel bead starter pack", "USB charging cable", "Quick-start guide"],
        faq: [
            { q: "When does it launch?", a: "Soon. Join the waitlist on this page and we will email you the moment it drops." },
            { q: "What does it fire?", a: "Soft water-gel beads that burst on impact and dry up clean. Eye protection is recommended." },
            { q: "Is it the same as the water guns?", a: "No. The Crimson is a gel blaster, a different category with more range and a higher fire rate." },
        ],
    },
};
