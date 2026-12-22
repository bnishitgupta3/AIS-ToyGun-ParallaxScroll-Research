import { Link } from "react-router-dom";
import LegalLayout, { Section } from "@/components/legal/LegalLayout";

export default function ReturnsShippingPage() {
    return (
        <LegalLayout title="Returns & Shipping Policy" updated="22 December 2026">
            <p>
                This page explains how we ship your order and how replacements,
                cancellations and shipping work. Up Your Play is a brand run by
                Sri Stita Machinery Pvt Ltd. We follow the Consumer Protection
                (E-Commerce) Rules, 2020 and the Consumer Protection Act, 2019.
                Please read this before you ask for a replacement.
            </p>

            <Section heading="1. Shipping and delivery">
                <p>
                    We ship all over India through trusted courier partners. We
                    usually pack and send your order in 1 to 3 working days. It
                    then reaches you in about 3 to 8 working days, based on where
                    you live. Far PIN codes can take a little longer. Any shipping
                    charge is shown at checkout.
                </p>
            </Section>

            <Section heading="2. Track your order">
                <p>
                    Once we ship, you get a tracking link by email, SMS or
                    WhatsApp. If you have any worry about delivery, write to us
                    with your order ID.
                </p>
            </Section>

            <Section heading="3. Replacements only. No refunds. No repairs.">
                <p>
                    We do not give cash refunds. We do not repair or service
                    products. If something is wrong with your order, we make it
                    right by sending you a replacement. That is the only way we
                    fix a problem.
                </p>
            </Section>

            <Section heading="4. When you can ask for a replacement">
                <p>
                    We replace an item only when the fault is from our side:
                </p>
                <ul className="list-disc space-y-1.5 pl-5 marker:text-[#F8290A]">
                    <li>It reached you damaged.</li>
                    <li>It has a making defect.</li>
                    <li>You got the wrong item.</li>
                </ul>
                <p>
                    You must tell us within 3 days of delivery. The item must be
                    unused and in its original box with all parts and
                    accessories. We cannot accept "changed my mind" requests.
                </p>
            </Section>

            <Section heading="5. Proof we need (unboxing video is a must)">
                <p>
                    To approve a replacement, we need a full unboxing video.
                    Start recording before you open the sealed package and keep
                    filming until the product is fully out. Also send clear
                    photos of the problem. Without an unboxing video, we cannot
                    approve the claim.
                </p>
                <p>
                    The easiest way to raise a request, and the one we
                    recommend, is to email us. Here is all you need to do:
                </p>
                <ul className="list-decimal space-y-1.5 pl-5 marker:font-bold marker:text-[#F8290A]">
                    <li>Email care@upyourplay.in within 3 days of delivery.</li>
                    <li>Add your order ID.</li>
                    <li>Attach your full unboxing video, from the sealed package.</li>
                    <li>Attach clear photos of the problem.</li>
                    <li>Write a short note on what went wrong.</li>
                </ul>
                <p>
                    We review and approve eligible requests within 3 business
                    days. Please wait for our approval before you send anything
                    back. We do not accept items sent back without approval.
                </p>
                <p>
                    You can also start on our{" "}
                    <Link to="/replace">replacement page</Link>: look up your
                    order, pick the item and the reason, and share your video and
                    photos.
                </p>
            </Section>

            <Section heading="6. If the same item is out of stock">
                <p>
                    If we cannot replace with the same item, we will send a
                    product of equal value, or give you store credit (a gift card
                    or coupon code you use at checkout) for the same amount. Store
                    credit is valid for 12 months from the day we issue it. We do
                    not give cash back.
                </p>
            </Section>

            <Section heading="7. Cancellations">
                <p>
                    We do not encourage cancellations, so please order only when
                    you are sure. In rare, genuine cases, you can ask to cancel by
                    emailing care@upyourplay.in before your order is dispatched. A
                    cancellation is valid only once we approve it. If we approve a
                    cancellation for a prepaid order, the amount is given as store
                    credit (a gift card or coupon code you use at checkout), not a
                    cash refund. Once an order has shipped it cannot be cancelled;
                    if something is wrong with it, the replacement process above
                    applies.
                </p>
            </Section>

            <Section heading="8. What we cannot replace">
                <p>
                    A replacement does not apply to:
                </p>
                <ul className="list-disc space-y-1.5 pl-5 marker:text-[#F8290A]">
                    <li>Items you no longer want.</li>
                    <li>Requests raised after 3 days of delivery.</li>
                    <li>Claims with no full unboxing video.</li>
                    <li>Damage from misuse, rough handling, normal wear, or water damage from wrong use.</li>
                    <li>Items without their original box and accessories.</li>
                    <li>Used gel beads and refills, unless they were faulty on arrival.</li>
                </ul>
            </Section>

            <Section heading="9. Damaged or wrong item on arrival">
                <p>
                    If your order comes damaged or you get the wrong item, tell
                    us within 3 days of delivery. Send your unboxing video and
                    clear photos so we can approve a free replacement quickly.
                </p>
            </Section>

            <Section heading="10. Contact and grievance">
                <p>
                    For help or any complaint, write to care@upyourplay.in.
                </p>
            </Section>
        </LegalLayout>
    );
}
