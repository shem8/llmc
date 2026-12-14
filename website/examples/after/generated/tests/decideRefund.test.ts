import { describe, expect, it } from "vitest";
import { decideRefund } from "../functions/decideRefund";
import { type RefundDecision, type RefundRequest } from "../models/refund";

const defaultRequest: RefundRequest = {
  amount: 40,
  damaged: false,
  daysSinceDelivery: 5,
  customerYears: 0,
};

const createRequest = (overrides: Partial<RefundRequest>): RefundRequest => ({
  ...defaultRequest,
  ...overrides,
});

describe("decideRefund", () => {
  it("approves a request for $40, not damaged, delivered 5 days ago, by a customer of 0 years", () => {
    const request: RefundRequest = defaultRequest;
    const decision: RefundDecision = decideRefund(request);
    expect(decision).toBe("approve");
  });

  it("approves a damaged item after 90 days", () => {
    const request: RefundRequest = createRequest({
      damaged: true,
      daysSinceDelivery: 90,
    });
    const decision: RefundDecision = decideRefund(request);
    expect(decision).toBe("approve");
  });

  it("rejects a request after 31 days", () => {
    const request: RefundRequest = createRequest({
      daysSinceDelivery: 31,
    });
    const decision: RefundDecision = decideRefund(request);
    expect(decision).toBe("reject");
  });

  it("approves a request after 30 days", () => {
    const request: RefundRequest = createRequest({
      daysSinceDelivery: 30,
    });
    const decision: RefundDecision = decideRefund(request);
    expect(decision).toBe("approve");
  });

  it("asks a manager for a refund of $501", () => {
    const request: RefundRequest = createRequest({
      amount: 501,
    });
    const decision: RefundDecision = decideRefund(request);
    expect(decision).toBe("ask-manager");
  });

  it("approves a refund of $500", () => {
    const request: RefundRequest = createRequest({
      amount: 500,
    });
    const decision: RefundDecision = decideRefund(request);
    expect(decision).toBe("approve");
  });

  it("gives store credit to a customer of 2 years after 31 days", () => {
    const request: RefundRequest = createRequest({
      customerYears: 2,
      daysSinceDelivery: 31,
    });
    const decision: RefundDecision = decideRefund(request);
    expect(decision).toBe("store-credit");
  });

  it("rejects a customer of 1 year after 31 days", () => {
    const request: RefundRequest = createRequest({
      customerYears: 1,
      daysSinceDelivery: 31,
    });
    const decision: RefundDecision = decideRefund(request);
    expect(decision).toBe("reject");
  });
});
