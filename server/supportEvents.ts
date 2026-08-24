import type { Response } from "express";

const subscribers = new Set<Response>();

export function subscribeToSupportUpdates(response: Response) {
  response.status(200);
  response.setHeader("Content-Type", "text/event-stream");
  response.setHeader("Cache-Control", "no-cache, no-transform");
  response.setHeader("Connection", "keep-alive");
  response.flushHeaders();
  response.write("event: ready\ndata: connected\n\n");
  subscribers.add(response);
  response.on("close", () => subscribers.delete(response));
}

export function publishSupportUpdate(event = "support-updated") {
  for (const subscriber of Array.from(subscribers)) {
    try {
      subscriber.write(`event: support\ndata: ${event}\n\n`);
    } catch {
      subscribers.delete(subscriber);
    }
  }
}

export function createConversationSignal(publicId: string, signal: "typing" | "read", actor: "visitor" | "operator", active?: boolean) {
  return JSON.stringify({ type: signal, publicId, actor, active });
}

export function publishConversationSignal(publicId: string, signal: "typing" | "read", actor: "visitor" | "operator", active?: boolean) {
  publishSupportUpdate(createConversationSignal(publicId, signal, actor, active));
}
