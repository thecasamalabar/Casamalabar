export default function Loading() {
  return (
    <main id="main" className="container page-space" aria-busy="true">
      <p role="status">Preparing your page…</p>
      <div className="skeleton" />
      <div className="skeleton short" />
    </main>
  );
}
