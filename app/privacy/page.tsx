export const metadata = { title: "Privacy policy", robots: { index: false } };
export default function Page() {
  return (
    <main id="main" className="container page-space">
      <div className="prose">
        <p className="eyebrow">CUSTOMER INFORMATION</p>
        <h1>Privacy policy</h1>
        <p className="notice">
          Prelaunch policy — requires business details before live sales.
        </p>
        <h2>Information used by this store</h2>
        <p>
          We store the name, email, hashed password, basket contents, delivery
          address and order details you provide. Session and basket cookies keep
          you signed in and maintain your basket. Passwords are never stored in
          plain text.
        </p>
        <h2>Payment and newsletter data</h2>
        <p>
          Online payment details are entered on the payment provider’s hosted
          page. This application stores payment references and statuses, not
          card numbers. Newsletter signup stores your email for the stated
          purpose; it does not automatically send campaigns.
        </p>
        <h2>Before public launch</h2>
        <p>
          This is a prelaunch policy draft. The operator must add its legal
          identity, privacy contact, retention periods, processor disclosures,
          rights-request process and applicable business-specific terms before
          enabling live sales.
        </p>
      </div>
    </main>
  );
}
