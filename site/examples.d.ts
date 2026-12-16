declare module "virtual:examples" {
  export const exampleSources: string[];
  export const examples: (() => import("solid-js").JSX.Element)[];
}
