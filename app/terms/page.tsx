export const metadata = { title: "Store terms", robots: { index: false } };
export default function Page() {
  return (
    <main id="main" className="container page-space">
      <div className="prose">
        <p className="eyebrow">CUSTOMER INFORMATION</p>
        <h1>Store terms</h1>
        <p className="notice">
          Prelaunch policy — requires business details before live sales.
        </p>
        <h2>Using the store</h2>
        <p>
          Product prices are shown in Indian rupees. Review the product,
          selected pack, quantity, address and total before placing an order.
          Product imagery in the sample catalogue illustrates ingredients and
          may not depict the final packaging.
        </p>
        <h2>Orders and payments</h2>
        <p>
          Orders reserve stock while payment is pending. An order is confirmed
          only after successful payment confirmation. The development
          test-payment flow does not charge money or place a real-world delivery
          request.
        </p>
        <h2>Prelaunch terms</h2>
        <p>
          The operator must publish its legal business name, address, customer
          support details, applicable licences, delivery commitments and
          cancellation, refund and dispute terms before accepting live orders.
          Sample catalogue information must be replaced with verified product
          details.
        </p>
      </div>
    </main>
  );
}
