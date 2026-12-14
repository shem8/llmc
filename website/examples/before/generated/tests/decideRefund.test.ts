import { decideRefund } from "../functions/decideRefund";
import { type RefundDecision, type RefundRequest } from "../models/refund";

import { describe, expect, it } from "vitest";

const defaultRequest: RefundRequest = {
  amount: 40,
  damaged: false,
  daysSinceDelivery: 5,
  customerYears: 0,
};

const damagedRequest: RefundRequest = {
  ...defaultRequest,
  damaged: true,
  daysSinceDelivery: 90,
};

const lateRequest: RefundRequest = {
  ...defaultRequest,
  daysSinceDelivery: 31,
};

const earlyRequest: RefundRequest = {
  ...defaultRequest,
  daysSinceDelivery: 30,
};

const highAmountRequest: RefundRequest = {
  ...defaultRequest,
  amount: 501,
};

const highAmountRequestApproved: RefundRequest = {
  ...defaultRequest,
  amount: 500,
};

describe("decideRefund", () => {
  it("approves a default request", () => {
    const decision: RefundDecision = decideRefund(defaultRequest);
    expect(decision).toBe("approve");
  });

  it("approves a damaged item after 90 days", () => {
    const decision: RefundDecision = decideRefund(damagedRequest);
    expect(decision).toBe("approve");
  });

  it("rejects a request after 31 days", () => {
    const decision: RefundDecision = decideRefund(lateRequest);
    expect(decision).toBe("reject");
  });

  it("approves a request after 30 days", () => {
    const decision: RefundDecision = decideRefund(earlyRequest);
    expect(decision).toBe("approve");
  });

  it("asks a manager for a refund of $501", () => {
    const decision: RefundDecision = decideRefund(highAmountRequest);
    expect(decision).toBe("ask-manager");
  });

  it("approves a refund of $500", () => {
    const decision: RefundDecision = decideRefund(highAmountRequestApproved);
    expect(decision).toBe("approve");
  });
});
