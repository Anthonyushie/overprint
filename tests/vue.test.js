import { test } from "node:test";
import { checkHost } from "./adapters.js";
test("Vue props update shared views and component disposal releases them", () =>
  checkHost(
    "vue",
    `
 import {createApp,h,ref} from "vue"
 const app=createApp({setup(){
 const id=ref("a")
 const item=(type,props,text)=>h(type,props,text?()=>text:undefined)
 return ()=>h(Surface,{theme:"overprint-mono"},()=>items(item,id.value,next=>id.value=next))
 }})
 app.mount(document.querySelector("main"))
 window.cleanup=()=>app.unmount()
`,
  ));
