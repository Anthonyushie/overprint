declare module "virtual:examples" {
  export const hostExamples: { React: string; Vue: string };
  export const exampleSources: string[];
  export const examples: (() => import("solid-js").JSX.Element)[];
}
