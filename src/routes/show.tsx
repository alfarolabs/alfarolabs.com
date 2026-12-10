import { createFileRoute } from "@tanstack/react-router";
import { published } from "../content";
import { pageHead } from "../lib/head";

export const Route = createFileRoute("/show")({
  head: () => pageHead("/show", published.show.meta),
  component: Show,
});

function Show() {
  const { hero, link } = published.show;
  return (
    <header className="hero">
      <h1 className="display">{hero.title.toText()}</h1>
      <p className="lede">{hero.lede.toText()}</p>
      <a className="button" href={link.href.toHref()}>{link.label.toText()}</a>
    </header>
  );
}
