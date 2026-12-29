import type { Metadata } from "next";
import { LegalPage, Mail } from "@/components/LegalPage";
import { FEATURES, SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={`This policy explains what ${SITE.legalName} collects when you use ${SITE.name}, why, and what you can do about it. We collect only what we need to ${FEATURES.snacks ? "sell you tickets, play films and deliver snacks" : "sell you tickets and play films"}. We do not sell your data and we do not show ads.`}
    >
      <h2>What we collect</h2>
      <ul>
        <li><strong>Account:</strong> your name, email address and password. The password is stored only in scrambled (hashed) form, so we cannot read it.</li>
        <li><strong>Profiles:</strong> the profile names and avatars you choose, whether a profile is a Kids profile, and a scrambled copy of any profile PIN.</li>
        <li><strong>Tickets and orders:</strong> what you bought, when, the price, and gift codes you sent or redeemed.</li>
        <li><strong>Payments:</strong> Razorpay handles the payment. We receive the payment ID and whether it succeeded, never your card, UPI or bank details.</li>
        <li><strong>Watching:</strong> which films each profile watches, where you stopped, your My List, and a random ID for each device that plays a film (used to enforce the one-screen limit per ticket).</li>
        {FEATURES.snacks && (
          <li><strong>Snack orders:</strong> the name, phone number and delivery address you give for that order.</li>
        )}
        <li><strong>Technical logs:</strong> IP address, browser type and error logs, kept by our hosting providers for security and to fix problems.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>to run your account, issue tickets and play the films you paid for;</li>
        <li>to resume films where you left off and suggest films you may like (suggestions are based only on what you watch here);</li>
        {FEATURES.snacks && (
          <li>to deliver snacks, which means sharing your name, phone and address with the kitchen preparing the order;</li>
        )}
        <li>to stop fraud, account sharing beyond the ticket&apos;s screen limit, and piracy;</li>
        <li>to answer you when you contact us, and to tell you about things that affect your tickets or account (such as {FEATURES.openingNights ? "a cancelled opening night" : "a film being withdrawn"} or a change to these policies). We do not send marketing messages unless you ask for them.</li>
      </ul>
      {FEATURES.boxOffice && <p>We publish a public box office chart. It shows ticket totals per film only, never who bought them.</p>}

      <h2>Who we share it with</h2>
      <p>Only with the companies that help us run the service, and only what each one needs:</p>
      <ul>
        <li><strong>Razorpay</strong> for payments;</li>
        <li><strong>hosting and storage providers</strong> (servers, database and film storage) that keep data on our behalf;</li>
        {FEATURES.snacks && (
          <li><strong>partner kitchens</strong> for snack orders;</li>
        )}
        <li><strong>authorities</strong>, if the law requires it.</li>
      </ul>
      <p>Some of these providers may store data on servers outside India. They are bound to protect it and to use it only to provide their service to us.</p>

      <h2>Cookies and local storage</h2>
      <p>
        We use essential cookies only: one keeps you signed in and one remembers which profile is watching. Your browser&apos;s local storage holds the random device ID. We do not use advertising or third-party tracking cookies. If you block cookies you will not be able to sign in.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Account, profile and watch data: while your account is open. When you close it, we delete it within 30 days.</li>
        <li>Order and payment records: as long as Indian tax and accounting law requires (usually 8 years), even after the account is closed.</li>
        {FEATURES.snacks && (
          <li>Snack delivery details: kept with the order record; not reused for anything else.</li>
        )}
      </ul>

      <h2>Your rights</h2>
      <p>
        Under India&apos;s Digital Personal Data Protection Act you can ask us for a copy of your data, ask us to correct it, or ask us to delete your account and data. Write to <Mail /> from the email address on your account. We reply within 30 days. If you are unhappy with our answer, you can complain to the Data Protection Board of India.
      </p>

      <h2>Security</h2>
      <p>Connections to the site are encrypted (HTTPS), passwords and PINs are hashed, and access to our systems is limited to the staff who need it. No system is perfectly secure; if a breach affects your data, we will tell you.</p>

      <h2>Children</h2>
      <p>Accounts are for adults. Children can watch on a parent&apos;s account using a Kids profile, which we do not use for anything except playback and suggestions inside that profile.</p>

      <h2>Contact</h2>
      <p>
        Privacy questions and requests: <Mail />. {SITE.legalName}, {SITE.address.join(", ")}.
      </p>
    </LegalPage>
  );
}
