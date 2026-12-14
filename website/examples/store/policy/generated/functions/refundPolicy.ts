import { type Decision, type Refund } from "../models/refund";

export function refundPolicy(refund: Refund): Decision {
  if (refund.damaged) {
    return "approve";
  }

  if (refund.days > 30) {
    return "reject";
  }

  if (refund.amount > 200) {
    return "ask-manager";
  }

  return "approve";
}
