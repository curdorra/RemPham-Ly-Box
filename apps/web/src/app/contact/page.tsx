import type { Metadata } from "next";
import { LegalPage, Mail } from "@/components/LegalPage";
import { FEATURES, SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Contact Us" };

export default function ContactPage() {
  return (
    <LegalPage title="Contact Us" intro={`Trouble with a film, a ticket${FEATURES.snacks ? ", a payment or a snack order" : " or a payment"}? Write to us and a person will answer.`} updated={false}>
      <h2>Email</h2>
      <p>
        <Mail />
        <br />
        We reply within 2 working days, usually sooner. For a problem with an order, please write from your account email and include the film name and the date you bought it.
      </p>

      {SITE.phone && (
        <>
          <h2>Phone</h2>
          <p>
            <a href={`tel:${SITE.phone.replace(/\s/g, "")}`}>{SITE.phone}</a>
          </p>
        </>
      )}

      <h2>Address</h2>
      <p>
        {SITE.legalName}
        {SITE.address.map((line) => (
          <span key={line}>
            <br />
            {line}
          </span>
        ))}
      </p>

      <h2>Before you write</h2>
      <ul>
        <li>Paid but no ticket? It can take a minute to appear. Reload My tickets. If it is still missing after 24 hours, write to us; see <a href="/refunds">Refunds &amp; Cancellations</a>.</li>
        <li>Film says it is playing on another screen? A standard ticket plays on one screen at a time. Close it on the other device, wait a minute, and try again.</li>
        <li>Forgot your password? Write to us from your account email and we will reset it.</li>
      </ul>
    </LegalPage>
  );
}
