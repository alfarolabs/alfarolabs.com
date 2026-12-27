import { HeadContent, Link, Scripts, createRootRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import appCss from "../styles/app.css?url";
import { fontPreloadLinks, iconLinks, published } from "../content";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
    ],
    links: [{ rel: "stylesheet", href: appCss }, ...fontPreloadLinks(), ...iconLinks()],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)" />
      </head>
      <body>
        <SiteHeader />
        <main id="main" tabIndex={-1}>{children}</main>
        <SiteFooter />
        {import.meta.env.DEV ? <Scripts /> : null}
      </body>
    </html>
  );
}

function NotFound() {
  const { metaTitle, title, body, link } = published.notFound;
  return (
    <header className="hero">
      <title>{metaTitle.toText()}</title>
      <h1 className="display">{title.toText()}</h1>
      <p className="lede">{body.toText()}</p>
      <Link className="button" to="/">{link.toText()}</Link>
    </header>
  );
}
