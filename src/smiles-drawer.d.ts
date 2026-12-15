declare module 'smiles-drawer' {
  type ParsedTree = unknown;
  type Vertex = { value?: { class?: number | string }; position: { x: number; y: number } };
  class Parser { static parse(smiles: string): ParsedTree }
  class SvgDrawer {
    constructor(options?: Record<string, unknown>);
    preprocessor: { graph: { vertices: Vertex[] } };
    svgWrapper: { svg: SVGSVGElement; minX: number; minY: number } | null;
    draw(tree: ParsedTree, target: SVGSVGElement | null, themeName?: string): SVGSVGElement;
  }
  const SmilesDrawer: { Parser: typeof Parser; SvgDrawer: typeof SvgDrawer };
  export default SmilesDrawer;
}
