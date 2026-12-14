import { createDiffRunner } from "../lib/text-diff-engine.js";

const runDiffRequest = createDiffRunner();

self.onmessage = async (event) => {
  const requestId = event.data?.requestId;
  const result = await runDiffRequest(event.data);
  self.postMessage({ ...result, requestId });
};
