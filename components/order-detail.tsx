import { Prisma } from "@prisma/client";
import { money } from "@/lib/money";
type Order = Prisma.OrderGetPayload<{
  include: { items: true; address: true; payment: true };
}>;
export function OrderDetail({ order: o }: { order: Order }) {
  return (
    <>
      <div className="order-facts">
        <span className="badge">{o.status}</span>
        <span>Payment: {o.payment?.status}</span>
        <span>{o.createdAt.toLocaleDateString("en-IN")}</span>
      </div>
      {o.payment?.provider === "mock" && (
        <p className="notice">Test order · No real payment was collected.</p>
      )}
      <div className="checkout-grid">
        <div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Quantity</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {o.items.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <b>{i.name}</b>
                      <small>
                        {i.variantLabel} · {i.sku}
                      </small>
                    </td>
                    <td>{i.quantity}</td>
                    <td>{money(i.price * i.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h2>Delivery address</h2>
          <address>
            {o.address.name}
            <br />
            {o.address.line1}
            <br />
            {o.address.line2 && (
              <>
                {o.address.line2}
                <br />
              </>
            )}
            {o.address.city}, {o.address.state} {o.address.pincode}
            <br />
            India
            <br />
            {o.address.phone}
            <br />
            {o.address.email}
          </address>
          {o.trackingNumber && (
            <p>
              <b>Tracking reference:</b> {o.trackingNumber}
            </p>
          )}
        </div>
        <aside className="summary">
          <h2>Order total</h2>
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd>{money(o.subtotal)}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd>{money(o.shipping)}</dd>
            </div>
            <div>
              <dt>Discount</dt>
              <dd>−{money(o.discount)}</dd>
            </div>
            <div className="total">
              <dt>Total</dt>
              <dd>{money(o.total)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </>
  );
}
