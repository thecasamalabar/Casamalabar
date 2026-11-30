import sources from "@/public/images/image-sources.json";
export const metadata = { title: "Photography credits" };
export default function Credits() {
  return (
    <main id="main" className="container page-space">
      <div className="prose">
        <h1>Photography credits</h1>
        <p>
          Our ingredient photography is shared with thanks to these
          photographers. Images illustrate ingredients and may not show final
          packaging.
        </p>
        {sources.map((source) => (
          <section id={source.id} key={source.id}>
            <h2 style={{ textTransform: "capitalize" }}>
              {source.id.replaceAll("-", " ")}
            </h2>
            <p>
              Photograph by {source.author}.{" "}
              <a href={source.source} target="_blank" rel="noreferrer">
                Original photograph
              </a>{" "}
              ·{" "}
              <a href={source.licenseUrl} target="_blank" rel="noreferrer">
                {source.license}
              </a>
              .
            </p>
            <p>
              {source.modifications}. Displayed with responsive cropping and
              image optimisation.
            </p>
          </section>
        ))}
      </div>
    </main>
  );
}
