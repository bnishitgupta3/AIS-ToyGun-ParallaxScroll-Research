import LegalLayout, { Section } from "@/components/legal/LegalLayout";

export default function TermsPage() {
    return (
        <LegalLayout title="Terms & Conditions" updated="22 December 2026">
            <p>
                These Terms cover how you use the Up Your Play website and buy our
                products. Up Your Play is a brand run by Sri Stita Machinery Pvt
                Ltd. These Terms follow the Indian Contract Act, 1872, the
                Consumer Protection Act, 2019, the Consumer Protection
                (E-Commerce) Rules, 2020, and the Information Technology Act,
                2000. When you use this website or place an order, you agree to
                these Terms.
            </p>

            <Section heading="1. Who can buy">
                <p>
                    You must be at least 18 years old (or use the site with a
                    parent or guardian) and able to enter a legal contract under
                    Indian law to buy from us.
                </p>
            </Section>

            <Section heading="2. Products and safety">
                <p>
                    Our products are water guns and gel blasters made for fun,
                    outdoor play with proper supervision. Please use them with
                    care and follow the safety instructions. Keep gel-bead
                    products away from young children, and never aim at the face
                    or eyes.
                </p>
            </Section>

            <Section heading="3. Prices and payment">
                <p>
                    All prices are in Indian Rupees (INR) and include GST unless
                    we say otherwise. We may correct any pricing mistake. An order
                    is confirmed only after a successful payment through our
                    approved payment gateways, or at dispatch for Cash on Delivery
                    orders.
                </p>
            </Section>

            <Section heading="4. Orders and acceptance">
                <p>
                    Your order is a request to buy. We may accept or decline any
                    order, for example if the item is out of stock, we suspect
                    fraud, or there is a pricing mistake. The deal is final only
                    when we confirm dispatch.
                </p>
            </Section>

            <Section heading="5. Replacements only. No refunds. No repairs.">
                <p>
                    We do not give cash refunds, and we do not repair or service
                    products. If an item reaches you damaged, has a making defect,
                    or is the wrong item, you can ask for a replacement within 3
                    days of delivery. You must share a full unboxing video and
                    clear photos, and the item must be unused and in its original
                    box with all accessories. If the same item is out of stock, we
                    send a product of equal value or give store credit (a gift
                    card or coupon code you use at checkout). The full rules are in
                    our Returns &amp; Shipping Policy. Nothing here takes away your
                    rights as a consumer under the law.
                </p>
            </Section>

            <Section heading="6. Our content">
                <p>
                    Everything on this website, such as the brand name, logos,
                    designs, 3D models, text and images, belongs to Sri Stita
                    Machinery Pvt Ltd (Up Your Play) and is protected by Indian
                    law. Please do not copy or use it without our written
                    permission.
                </p>
            </Section>

            <Section heading="7. Our liability">
                <p>
                    As far as the law allows, we are not responsible for any
                    indirect loss that comes from misusing our products. Nothing
                    in these Terms takes away your rights as a consumer under the
                    Consumer Protection Act, 2019.
                </p>
            </Section>

            <Section heading="8. Governing law">
                <p>
                    Indian law governs these Terms. Subject to your rights as a
                    consumer, the courts at our registered place of business will
                    handle any dispute.
                </p>
            </Section>

            <Section heading="9. Complaints">
                <p>
                    For any complaint, write to our Grievance Officer at
                    hello@upyourplay.in. You can also reach the National Consumer
                    Helpline (1915) or your local Consumer Disputes Redressal
                    Commission.
                </p>
            </Section>

            <p className="text-[13px] text-[#1a1a1a]/45">
                This document is a template provided for compliance scaffolding and
                should be reviewed by qualified legal counsel before publication.
            </p>
        </LegalLayout>
    );
}
