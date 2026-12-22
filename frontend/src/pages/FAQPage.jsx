import { Link } from "react-router-dom";
import LegalLayout, { Section } from "@/components/legal/LegalLayout";

export default function FAQPage() {
    return (
        <LegalLayout title="Frequently Asked Questions">
            <p>
                Quick answers about Up Your Play blasters, orders and play. Still
                stuck? Reach us any time on the{" "}
                <Link to="/contact" className="text-[#F8290A] underline-offset-2 hover:underline">
                    Contact
                </Link>{" "}
                page.
            </p>

            <Section heading="What are Up Your Play blasters for?">
                <p>
                    All-year, all-weather play. Garden duty, pool days, rooftop
                    ambushes, lawns and backyard battles, our blasters are built
                    for every season, not just summer. Point one wherever the fun
                    is and dream up the rest.
                </p>
            </Section>

            <Section heading="Are they safe for children?">
                <p>
                    Our products are water toys meant for fun with an adult
                    around. We suggest them for ages 3 and up. Keep gel-bead
                    products away from very young children, and never aim at the
                    face or eyes.
                </p>
            </Section>

            <Section heading="Do you ship across India?">
                <p>
                    Yes. We ship all over India through trusted courier partners.
                    Shipping times, charges and coverage are on our{" "}
                    <Link to="/returns" className="text-[#F8290A] underline-offset-2 hover:underline">
                        Returns &amp; Shipping
                    </Link>{" "}
                    page.
                </p>
            </Section>

            <Section heading="How can I pay?">
                <p>
                    All major UPI apps, debit and credit cards, net banking and
                    popular wallets, through RBI-approved, PCI-DSS certified
                    payment gateways. Prices are in Indian Rupees (INR) and
                    include GST unless we say otherwise.
                </p>
            </Section>

            <Section heading="Can I return or replace a product?">
                <p>
                    We help with replacements only. We do not give cash refunds,
                    and we do not repair products. If an item reaches you damaged,
                    has a making defect, or is the wrong item, tell us within 3
                    days of delivery. The item must be unused and in its original
                    box with all parts. You must also share a full unboxing video,
                    or we cannot approve the claim. If the same item is out of
                    stock, you get a product of equal value or store credit. See{" "}
                    <Link to="/returns" className="text-[#F8290A] underline-offset-2 hover:underline">
                        Returns &amp; Shipping
                    </Link>{" "}
                    for the full rules and how to raise a request.
                </p>
            </Section>

            <Section heading="My blaster arrived damaged or faulty. What do I do?">
                <p>
                    Tell us within 3 days of delivery. Email{" "}
                    <a href="mailto:care@upyourplay.in" className="text-[#F8290A] underline-offset-2 hover:underline">
                        care@upyourplay.in
                    </a>{" "}
                    with your order ID, a full unboxing video and clear photos of
                    the problem. We review and approve eligible requests within 3 business days, then we arrange a free
                    replacement at no extra cost. If the same item is out of
                    stock, you get a product of equal value or store credit. We do
                    not give cash refunds.
                </p>
            </Section>

            <Section heading="Where can I buy gel-bead refills?">
                <p>
                    We sell refills for our gel blasters on this store and restock
                    them often. Sign up for drop alerts in the footer to hear when
                    limited runs and bundles go live.
                </p>
            </Section>

            <Section heading="How do I track my order?">
                <p>
                    Once your order ships, you get a tracking link by email and
                    SMS. For any help, contact{" "}
                    <a href="mailto:care@upyourplay.in" className="text-[#F8290A] underline-offset-2 hover:underline">
                        care@upyourplay.in
                    </a>{" "}
                    with your order ID.
                </p>
            </Section>
        </LegalLayout>
    );
}
