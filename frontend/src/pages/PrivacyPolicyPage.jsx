import LegalLayout, { Section } from "@/components/legal/LegalLayout";
import ManageCookies from "@/components/ManageCookies";

export default function PrivacyPolicyPage() {
    return (
        <LegalLayout title="Privacy Policy" updated="22 December 2026">
            <p>
                This policy explains how Up Your Play, a brand run by Sri Stita
                Machinery Pvt Ltd ("we", "us", "our"), collects, uses, stores,
                shares and protects your personal data when you visit or buy from
                our website. We handle your data in line with the Information
                Technology Act, 2000, the IT (Reasonable Security Practices)
                Rules, 2011, and the Digital Personal Data Protection Act, 2023
                (DPDP Act).
            </p>

            <Section heading="1. What we collect">
                <p>
                    We may collect: (a) your name, email, phone, and billing and
                    shipping address; (b) your order and payment details; (c)
                    technical data like your IP address, device, browser and how
                    you use the site; and (d) anything you share with us through
                    forms or support messages. We do not collect more sensitive
                    data than we need to process your order.
                </p>
            </Section>

            <Section heading="2. How we use it">
                <p>
                    We use your data to process and deliver orders, give you
                    support, send order updates and (with your consent) offers,
                    stop fraud, follow the law, and make our products and website
                    better.
                </p>
            </Section>

            <Section heading="3. Your consent and rights">
                <p>
                    When you use our website, you agree to this policy. Under the
                    DPDP Act you can see, correct, update and delete your personal
                    data, take back your consent, and raise a complaint. To do
                    this, contact our Grievance Officer below.
                </p>
            </Section>

            <Section heading="4. Who we share it with">
                <p>
                    We share your data only with trusted partners (payment
                    gateways, courier partners, analytics) and only to complete
                    your order, or when the law requires it. We never sell your
                    personal data.
                </p>
            </Section>

            <Section heading="5. Payment safety">
                <p>
                    Payments go through RBI-approved, PCI-DSS certified payment
                    gateways. We do not store your full card details on our
                    servers.
                </p>
            </Section>

            <Section heading="6. Cookies">
                <p>
                    We use cookies and similar tools to keep the site working and
                    to see how it is used. You can control cookies in your browser
                    settings, or turn analytics cookies off (or back on) for this
                    browser here:
                </p>
                <ManageCookies />
            </Section>

            <Section heading="7. How long we keep it, and how we protect it">
                <p>
                    We keep your data only as long as we need it for the reasons
                    above, or as long as the law requires. We use reasonable
                    security steps to protect it from unauthorised access, change
                    or sharing.
                </p>
            </Section>

            <Section heading="8. Children">
                <p>
                    Our products are water toys meant for use with adult
                    supervision. We do not knowingly collect data from children
                    without a parent's clear consent.
                </p>
            </Section>

            <Section heading="9. Grievance Officer">
                <p>
                    As required by the IT Act, 2000 and the DPDP Act, 2023, you
                    can reach our Grievance Officer at:
                </p>
                <p>
                    Grievance Officer, Up Your Play<br />
                    Email: hello@upyourplay.in<br />
                    We aim to reply to complaints within 24 hours and solve them
                    within the time the law allows.
                </p>
            </Section>

            <p className="text-[13px] text-[#1a1a1a]/45">
                This document is a template provided for compliance scaffolding and
                should be reviewed by qualified legal counsel before publication.
            </p>
        </LegalLayout>
    );
}
