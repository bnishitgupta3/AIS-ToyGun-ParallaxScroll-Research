import ProductShowcaseTemplate from "./ProductShowcaseTemplate";
import { asset } from "@/lib/asset";

const M416_PRODUCT = {
    modelUrl:    asset("/assets/m416-watergun.glb"),
    name:        "M416",
    code:        "M416",
    category:    "Water Gun",
    tagline:     "Fully Electric · Automatic · Trigger-Only",
    eyebrow:     "/// Up Your Play · 2026",
    accentColor: "#3b82f6",   // electric blue
    accentDeep:  "#1d4ed8",
    mrp:         1999,
    price:       1299,
    specs: [
        { label: "PLAY TIME",     value: "3-4 hrs*" },
        { label: "RANGE",         value: "8-10 m" },
        { label: "BATTERY",       value: "3.7V 500mAh" },
        { label: "TANK CAPACITY", value: "300 ml" },
        { label: "MODE",          value: "Automatic" },
    ],
    specsTitle: ["Engineered for", "Maximum", "Range."],
    specsDescription:
        "Zero pumping, zero priming. Just pull the trigger. The motor " +
        "delivers full-auto fire from a 300 ml tank.",
    version:     "v1.0.0 · M416",
    unitLabel:   "7B-416 · In stock",
    homeLink:    "/",
    currentLink: "/product/m416",
};

export default function M416Showcase() {
    return <ProductShowcaseTemplate product={M416_PRODUCT} />;
}
