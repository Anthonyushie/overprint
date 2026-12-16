import "@vincentkoc/overprint/css";
import {
  Surface,
  Button,
  NetworkGraph,
  TraceWaterfall,
  ContextMeter,
  EvalMatrix,
} from "@vincentkoc/overprint/vue";
import { h, ref, defineComponent } from "vue";
const spans = [
  { id: "a", label: "Read", start: 0, duration: 12 },
  { id: "b", label: "Write", start: 12, duration: 31 },
];
const edges = [{ from: "a", to: "b" }];
export default defineComponent({
  setup() {
    const id = ref("a");
    const onChange = (next: string) => (id.value = next);
    return () =>
      h(Surface, { theme: "overprint-mono" }, () => {
        const value = id.value;
        return [
          h(Button, { onClick: () => onChange("a") }, () => "Restart"),
          h(NetworkGraph, {
            label: "Flow",
            nodes: spans,
            edges,
            value,
            onChange,
          }),
          h(TraceWaterfall, { label: "Time", spans, value, onChange }),
          h(ContextMeter, {
            limit: 100,
            label: "Budget",
            sections: [{ label: "Output", tokens: value === "a" ? 20 : 40 }],
          }),
          h(EvalMatrix, {
            label: "Scores",
            columns: ["Pass"],
            rows: [{ id: "a", label: "Case", scores: [1] }],
          }),
        ];
      });
  },
});
