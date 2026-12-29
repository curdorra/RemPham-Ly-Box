import type { Metadata } from "next";
import { LegalPage, Mail } from "@/components/LegalPage";
import { FEATURES, SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Shipping & Delivery" };

export default function ShippingPage() {
  return (
    <LegalPage
      title="Shipping & Delivery"
      intro={
        FEATURES.snacks
          ? `${SITE.name} sells two kinds of things: film tickets, which are digital and delivered instantly to your account, and snacks, which our partner kitchens deliver to your door in Aizawl. Nothing is shipped by post or courier.`
          : `${SITE.name} sells film tickets. They are digital and delivered instantly to your account. Nothing is shipped by post or courier.`
      }
    >
      <h2>Film tickets (digital)</h2>
      <ul>
        <li><strong>How they are delivered.</strong> A ticket is added to your account as soon as your payment is confirmed, usually within a few seconds. You will find it under My tickets, and the film&apos;s page shows a Watch button.</li>
        <li><strong>No physical delivery.</strong> Films are streamed in your browser or on your device. There is nothing to ship, and no delivery charge.</li>
        <li><strong>Gift tickets.</strong> Extra tickets in an order appear as gift codes in your account straight away. You pass them on yourself.</li>
        {FEATURES.openingNights && (
          <li><strong>Opening nights.</strong> The ticket is delivered at once, but the film can only be watched live from the premiere time shown on the film&apos;s page.</li>
        )}
        <li><strong>If the ticket does not appear.</strong> Reload My tickets. If it is still missing a few minutes after you paid, write to us; if no ticket is issued, the payment is refunded (see <a href="/refunds">Refunds &amp; Cancellations</a>).</li>
      </ul>

      {FEATURES.snacks && (
        <>
          <h2>Snacks (delivered to your door)</h2>
          <ul>
            <li><strong>Where we deliver.</strong> Within Aizawl, in the areas our partner kitchens serve. If your address is outside those areas, the order cannot be placed.</li>
            <li><strong>When.</strong> Choose &ldquo;as soon as possible&rdquo; or a time before your film starts. Most orders arrive within 30 to 60 minutes of the kitchen accepting them. Delivery times are estimates and can be longer in bad weather or heavy traffic.</li>
            <li><strong>Charges.</strong> Any delivery charge is shown at checkout before you pay.</li>
            <li><strong>Who delivers.</strong> The partner kitchen that prepares your order delivers it. We share your name, phone number and address with that kitchen only for this order.</li>
            <li><strong>Please be reachable.</strong> Keep your phone on and give clear directions. If the rider cannot reach you or find the address after trying, the order may be treated as delivered.</li>
            <li><strong>Late, missing or wrong orders.</strong> Tell us within 24 hours of delivery. Refunds for snack orders are covered in <a href="/refunds">Refunds &amp; Cancellations</a>.</li>
          </ul>
        </>
      )}

      <h2>Contact</h2>
      <p>
        Questions about a ticket{FEATURES.snacks && " or a delivery"}: <Mail />. {SITE.legalName}, {SITE.address.join(", ")}.
      </p>
    </LegalPage>
  );
}
