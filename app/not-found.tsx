import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main" className="container empty page-space">
      <p className="eyebrow">404 · A MISSING INGREDIENT</p>
      <h1>
        This page isn’t
        <br />
        <em>in our pantry.</em>
      </h1>
      <Link className="button" href="/products">
        Back to the spices
      </Link>
    </main>
  );
}
