declare module "virtual:catalog" {
  export const catalog: { name: string; group: string }[];
}
declare module "virtual:examples" {
  export const usage: string[];
  export const examples: (() => import("solid-js").JSX.Element)[];
}
