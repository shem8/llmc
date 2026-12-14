import { type RefundDecision } from "../models/refund";

export function refundMessage(decision: RefundDecision, amount: number): string {
  switch (decision) {
    case "approve":
      return `Your refund of $${amount.toFixed(2)} is on its way.`;
    case "ask-manager":
      return "We are checking your refund and will write to you tomorrow.";
    case "reject":
      return "This order was delivered too long ago to refund.";
    default:
      throw new Error(`Unknown refund decision: ${decision}`);
  }
}
