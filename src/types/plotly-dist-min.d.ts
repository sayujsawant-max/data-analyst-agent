// The plotly.js-dist-min package ships a single ready-to-use minified bundle
// and does not include type declarations. We only need a structural type for
// the factory + the downloadImage method we use in ChartCard.
declare module "plotly.js-dist-min" {
  interface DownloadImageOptions {
    format: "png" | "svg" | "jpeg" | "webp";
    filename?: string;
    width?: number;
    height?: number;
    scale?: number;
  }
  const Plotly: {
    downloadImage: (gd: HTMLElement, opts: DownloadImageOptions) => Promise<string>;
    [key: string]: unknown;
  };
  export default Plotly;
}
