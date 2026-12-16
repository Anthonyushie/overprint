import { test } from "node:test";
import { checkHost } from "./adapters.js";
test("the Vue guide updates and unmounts shared data views", () =>
  checkHost(
    "vue",
    `
 import {createApp} from "vue"
 const app=createApp(App)
 app.mount(document.querySelector("main"))
 window.cleanup=()=>app.unmount()
`,
  ));
