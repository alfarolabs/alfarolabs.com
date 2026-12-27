import type { published } from "../content";

type Shot = (typeof published.software.products)[0]["shot"];

export function Shot({ shot }: { shot: Shot }) {
  return (
    <picture>
      <source srcSet={shot.darkSrcSet} sizes={shot.sizes} media="(prefers-color-scheme: dark)" />
      <img
        className="shot"
        src={shot.light}
        srcSet={shot.lightSrcSet}
        sizes={shot.sizes}
        alt={shot.alt.toText()}
        width={shot.width}
        height={shot.height}
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}
