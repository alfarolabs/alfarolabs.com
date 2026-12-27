import { Link, createFileRoute } from "@tanstack/react-router";
import { BookingLink } from "../components/BookingLink";
import { Section } from "../components/Section";
import { Shot } from "../components/Shot";
import { published } from "../content";
import { pageHead } from "../lib/head";

export const Route = createFileRoute("/")({
  head: () => pageHead("/", published.home.meta),
  component: Home,
});

function Home() {
  const { hero, rows } = published.home;
  const { headshot } = published.photos;
  return (
    <>
      <header className="hero">
        <div className="hero-text">
          <h1 className="display">{hero.title.toText()}</h1>
          <p className="lede">{hero.lede.toText()}</p>
          <BookingLink />
        </div>
        {headshot ? (
          <img className="portrait" src={headshot.src} alt={headshot.alt.toText()} width={headshot.width} height={headshot.height} />
        ) : null}
      </header>
      <div className="rows">
        {rows.map((row) => (
          <Section key={row.to} heading={<Link to={row.to}>{row.name.toText()}</Link>}>
            <p>{row.body.toText()}</p>
            {"shot" in row ? <Shot shot={row.shot} /> : null}
            {"photo" in row ? (
              <img className="product-hero" src={row.photo.src} srcSet={row.photo.srcSet} sizes={row.photo.sizes} alt={row.photo.alt.toText()} width={row.photo.width} height={row.photo.height} loading="lazy" decoding="async" />
            ) : null}
          </Section>
        ))}
      </div>
    </>
  );
}
