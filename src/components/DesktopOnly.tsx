interface DesktopOnlyProps {
  id: string;
  children: JSX.Element;
}

/**
 * Renders its children only on screens at least Tailwind's `md` breakpoint (768px) wide. The
 * decision is made once, when the page loads: on smaller screens the children are never added to
 * the page, so nothing inside them (charts, scripts) runs, and resizing does not bring them back.
 */
export const DesktopOnlyHtml = ({ id, children }: DesktopOnlyProps) => (
  <>
    {/* A <template>'s content is inert until it is cloned into the document. */}
    <template id={id}>{children}</template>
    {/* <style onload> also runs when HTMX swaps the page in, unlike an inline <script>. */}
    <style
      onload={`if (window.matchMedia("(min-width: 768px)").matches) {
        const template = document.getElementById("${id}");
        const content = template.content.cloneNode(true);
        const nodes = [...content.children];
        template.replaceWith(content);
        nodes.forEach((node) => window._hyperscript?.processNode(node));
      }`}
    ></style>
  </>
);
