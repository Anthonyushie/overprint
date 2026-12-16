import { test } from "node:test";
import { checkHost } from "./adapters.js";
test("React updates and unmounts the installed data views in Strict Mode", () =>
  checkHost(
    "react",
    `
 import {createElement as h,StrictMode,useState} from "react"
 import {createRoot} from "react-dom/client"
 function App(){const [id,set]=useState("a");return h(Surface,{theme:"overprint-night"},...items(h,id,set))}
 const root=createRoot(document.querySelector("main"))
 root.render(h(StrictMode,null,h(App)))
 window.cleanup=()=>root.unmount()
`,
  ));
