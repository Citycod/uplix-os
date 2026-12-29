import { describe, expect, it } from "vitest";
import { pushSubscriptionSchema } from "./schemas";

describe("pushSubscriptionSchema", () => {
  it("accepts secure browser subscription data", () => {
    expect(pushSubscriptionSchema.safeParse({
      endpoint: "https://push.example.dev/endpoint",
      p256dh: "a-valid-browser-public-key-value-with-sufficient-length",
      auth: "browser-auth-secret",
    }).success).toBe(true);
  });

  it("rejects insecure or incomplete endpoints", () => {
    expect(pushSubscriptionSchema.safeParse({ endpoint: "http://push.example.dev", p256dh: "short", auth: "short" }).success).toBe(false);
  });
});
