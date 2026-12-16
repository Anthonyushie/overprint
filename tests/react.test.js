import { test } from "node:test";
import { checkHost } from "./adapters.js";
test("the React guide updates and unmounts data views in Strict Mode", () =>
  checkHost(
    "react",
    `
 import {createElement as h,StrictMode} from "react"
 import {createRoot} from "react-dom/client"
 const root=createRoot(document.querySelector("main"))
 root.render(h(StrictMode,null,h(App)))
 window.cleanup=()=>root.unmount()
`,
  ));
