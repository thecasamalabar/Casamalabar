export const metadata = {
  title: "Shipping & returns",
  robots: { index: false },
};
export default function Page() {
  return (
    <main id="main" className="container page-space">
      <div className="prose">
        <p className="eyebrow">CUSTOMER INFORMATION</p>
        <h1>Shipping & returns</h1>
        <p className="notice">
          Prelaunch policy — requires business details before live sales.
        </p>
        <h2>Delivery within India</h2>
        <p>
          Casamalabar currently supports Indian delivery addresses. Shipping
          charges and any complimentary shipping threshold appear in your basket
          before checkout.
        </p>
        <h2>Delivery estimates</h2>
        <p>
          Dispatch times, delivery estimates, courier partners and the returns
          contact must be published by the store operator before live orders are
          accepted. This prelaunch store does not promise a delivery date.
        </p>
        <h2>Returns and damaged items</h2>
        <p>
          The store operator must publish the applicable return, refund and
          damaged-item procedures before launch. Keep the packaging and order
          number when reporting an issue.
        </p>
      </div>
    </main>
  );
}
