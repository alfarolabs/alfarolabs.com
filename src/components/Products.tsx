import { published } from "../content";
import { Section } from "./Section";
import { Shot } from "./Shot";

export function Products() {
  return (
    <>
      {published.software.products.map((product) => (
        <Section key={product.name.toText()} heading={product.name.toText()}>
          <p>{product.body.toText()}</p>
          <a className="text-link" href={product.link.href.toHref()}>
            {product.link.label.toText()}
          </a>
          <Shot shot={product.shot} />
        </Section>
      ))}
    </>
  );
}
