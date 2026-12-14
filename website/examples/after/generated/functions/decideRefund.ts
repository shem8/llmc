import { type RefundDecision, type RefundRequest } from "../models/refund";

export function decideRefund(request: RefundRequest): RefundDecision {
  if (request.damaged) {
    return "approve";
  }

  if (request.daysSinceDelivery > 30) {
    return request.customerYears >= 2 ? "store-credit" : "reject";
  }

  if (request.amount > 500) {
    return "ask-manager";
  }

  return "approve";
}
