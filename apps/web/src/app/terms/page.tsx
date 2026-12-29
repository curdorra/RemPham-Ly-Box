import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Mail } from "@/components/LegalPage";
import { FEATURES, SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of Use" };

export default function TermsPage() {
  // Section 4 (Snacks) is only there while snacks are on; later sections move up without it.
  const shift = FEATURES.snacks ? 1 : 0;
  return (
    <LegalPage
      title="Terms of Use"
      intro={`${SITE.name} is a streaming service for Mizo films, run by ${SITE.legalName}. You buy a ticket for each film you want to watch. There is no subscription. By creating an account or buying a ticket you agree to these terms.`}
    >
      <h2>1. Your account</h2>
      <ul>
        <li>You need an account to buy tickets and watch films. Give us a real email address and keep your password to yourself. You are responsible for what happens on your account.</li>
        <li>You must be at least 18 to create an account and pay. Younger viewers can watch on a parent&apos;s account, using a Kids profile.</li>
        <li>You can add several profiles to one account. Kids profiles only show films rated for children, and any profile can be locked with a PIN. Parents decide what their children watch; ratings are a guide.</li>
      </ul>

      <h2>2. Tickets and watching</h2>
      <ul>
        <li><strong>One ticket, one film.</strong> A ticket lets you watch one film (or one series, where stated) for your own personal, private viewing.</li>
        <li><strong>Viewing window.</strong> The window starts the first time you press play, not when you buy. Its length is shown on the film&apos;s page before you pay (usually 48 hours). Within the window you can watch as often as you like. A ticket you have not started does not expire.</li>
        <li><strong>Screens.</strong> A standard ticket plays on one screen at a time. To watch on another device, stop the film on the first one; the screen frees up within about a minute.</li>
        {FEATURES.openingNights && (
          <li><strong>Opening nights.</strong> Some films premiere at a set time, and everyone watches together. A ticket for an opening night can only be used to watch live at that time. Watching live does not use up your viewing window: after the premiere the same ticket works as an ordinary on-demand ticket.</li>
        )}
        <li><strong>Gift tickets.</strong> If you buy more than one ticket in an order, the extra tickets come as gift codes. Anyone with an account can redeem a code once. Treat codes like cash: we cannot replace a code someone else has already redeemed.</li>
        <li>You need a reliable internet connection and a supported browser or device. Picture quality depends on your connection.</li>
      </ul>

      <h2>3. Prices and payment</h2>
      <ul>
        <li>Prices are in Indian rupees (₹) and are shown before you pay. Any taxes are shown at checkout.</li>
        <li>Payments are processed by Razorpay. We do not see or store your card, UPI or bank details.</li>
        <li>A ticket is issued as soon as the payment is confirmed. If money leaves your account but no ticket appears, see our <Link href="/refunds">Refunds &amp; Cancellations</Link> policy.</li>
      </ul>

      {FEATURES.snacks && (
        <>
          <h2>4. Snacks</h2>
          <p>
            Where available, you can order snacks with your ticket. They are prepared and delivered by our partner kitchens, in the areas shown at checkout. Delivery times are estimates. Cancellations and problems with an order are covered in the{" "}
            <Link href="/refunds">Refunds &amp; Cancellations</Link> policy.
          </p>
        </>
      )}

      <h2>{4 + shift}. What you may not do</h2>
      <p>The films belong to their makers. They are licensed to us, and through your ticket to you, for private viewing only. You may not:</p>
      <ul>
        <li>record, download, copy, rebroadcast or share any film or part of it;</li>
        <li>show a film in public or charge anyone to watch it;</li>
        <li>share your account, ticket or playback links with people outside your household, or sell gift codes;</li>
        <li>get around the protections on our films, or use the service in a way that harms it or other viewers.</li>
      </ul>
      <p>If we find that an account has broken these rules, we may end its tickets and close it without a refund. Piracy hurts Mizo filmmakers, and we may pass evidence to the rights holders.</p>

      <h2>{5 + shift}. Changes to the catalogue and the service</h2>
      <ul>
        <li>Films are licensed for limited periods. A film may be withdrawn. If a film you have a ticket for is withdrawn before you start watching it, we will refund that ticket.</li>
        <li>We may change or pause the service for maintenance.{FEATURES.openingNights && " If an opening night has to be cancelled or moved, we will tell you and you can choose a refund."}</li>
        <li>We may update these terms. The date at the top shows the latest version. If a change matters, we will tell you by email or on the site before it takes effect.</li>
      </ul>

      <h2>{6 + shift}. Liability</h2>
      <p>
        We work hard to keep films playing, but we cannot promise the service will always be available or free of errors. If something on our side stops you watching a film you paid for, our responsibility is limited to giving you a fresh ticket or refunding what you paid for that ticket. Nothing in these terms removes rights you have under Indian consumer law.
      </p>

      <h2>{7 + shift}. Closing your account</h2>
      <p>You can ask us to close your account at any time (see the <Link href="/contact">Contact</Link> page). Unused tickets on a closed account are lost unless you ask for them to be refunded under our refund policy first.</p>

      <h2>{8 + shift}. Law</h2>
      <p>These terms are governed by the laws of India. Any dispute goes to the courts of {SITE.jurisdiction}.</p>

      <h2>{9 + shift}. Contact</h2>
      <p>Questions about these terms: <Mail />.</p>
    </LegalPage>
  );
}
