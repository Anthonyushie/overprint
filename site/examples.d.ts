declare module "virtual:examples" {
  export const catalog: { name: string; group: string; usage: string }[];
  export const examples: (() => import("solid-js").JSX.Element)[];
}
