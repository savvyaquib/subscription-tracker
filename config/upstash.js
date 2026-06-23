import { QSTASH_TOKEN, QSTASH_URL } from "./env.js";

let workflowClient = null;

try {
  if (QSTASH_TOKEN && QSTASH_URL) {
    const { Client } = await import("@upstash/workflow");
    workflowClient = new Client({ token: QSTASH_TOKEN, baseUrl: QSTASH_URL });
  }
} catch (_) {
  // Upstash not configured — email reminders disabled
}

export { workflowClient };
