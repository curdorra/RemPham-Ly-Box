import type { Metadata } from "next";
import { LegalPage, Mail } from "@/components/LegalPage";
import { FEATURES, SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Refunds & Cancellations" };

export default function RefundsPage() {
  return (
    <LegalPage
      title="Refunds & Cancellations"
      intro="A ticket is a digital product that you can start using straight away, so tickets are generally not refundable once a film has been played. But if something goes wrong on our side, you get your money back."
    >
      <h2>Film tickets: when you get a full refund</h2>
      <ul>
        <li><strong>Charged, but no ticket.</strong> If your payment went through but no ticket was issued, we refund it automatically. If you do not see the ticket or the refund within 24 hours, write to us.</li>
        <li><strong>Charged twice.</strong> Duplicate payments for the same order are refunded in full.</li>
        <li><strong>The film would not play.</strong> If a fault on our side stopped you watching, and we cannot fix it within your viewing window, we refund the ticket or give you a fresh one, as you prefer.</li>
        {FEATURES.openingNights && (
          <li><strong>Opening night cancelled or moved.</strong> If we cancel or move a premiere, you can keep the ticket for the new time or on-demand viewing, or ask for a refund.</li>
        )}
        <li><strong>Film withdrawn.</strong> If a film is removed from the catalogue before you start watching it, we refund the ticket.</li>
        <li><strong>Changed your mind.</strong> A ticket that has never been played and was bought within the last 7 days can be refunded on request. This does not apply to {FEATURES.openingNights && "opening night tickets once the premiere has started, or to "}gift codes that have been redeemed.</li>
      </ul>

      <h2>Film tickets: when we cannot refund</h2>
      <ul>
        <li>once the viewing window has started (after the first play), except for a fault on our side as above;</li>
        <li>for a ticket that ran out because the viewing window ended before you finished;</li>
        <li>for problems caused by your own internet connection or device, when the film plays normally elsewhere;</li>
        <li>for accounts closed for breaking our <a href="/terms">Terms of Use</a>.</li>
      </ul>

      {FEATURES.snacks && (
        <>
          <h2>Snack orders</h2>
          <ul>
            <li><strong>Cancelling:</strong> you can cancel for a full refund until the kitchen accepts the order. After that, food is being prepared and the order cannot be cancelled.</li>
            <li><strong>Missing, wrong or spoiled items:</strong> tell us within 24 hours of delivery, with a photo if you can. We refund those items.</li>
            <li><strong>Not delivered:</strong> if an order never arrives, we refund it in full.</li>
            <li>If an order with both tickets and snacks is refunded, each part follows its own rule above.</li>
          </ul>
        </>
      )}

      <h2>How refunds are paid</h2>
      <p>
        Refunds go back to the payment method you used (card, UPI, net banking or wallet), through Razorpay. We start the refund within 2 working days of approving it. Your bank usually takes a further 5 to 7 working days to show it. A refunded ticket stops working straight away.
      </p>

      <h2>How to ask for a refund</h2>
      <p>
        Write to <Mail /> from your account email, with the film name, the date of purchase and what went wrong. Your tickets are listed under My tickets. We reply within 2 working days.
      </p>
      <p className="text-sm text-ink-3">
        {SITE.legalName}, {SITE.address.join(", ")}.
      </p>
    </LegalPage>
  );
}
