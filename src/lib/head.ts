import { published, siteOrigin } from "../content";

interface PageMeta {
  readonly title: { toText(): string };
  readonly description: { toText(): string };
}

export function pageHead(path: "/" | "/services" | "/software" | "/hardware" | "/show", meta: PageMeta) {
  const title = meta.title.toText();
  const description = meta.description.toText();
  const canonical = path === "/" ? `${siteOrigin}/` : `${siteOrigin}${path}`;

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: published.name.toText() },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: canonical }],
  };
}
