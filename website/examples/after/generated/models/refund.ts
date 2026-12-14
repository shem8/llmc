export interface RefundRequest {
  amount: number;
  damaged: boolean;
  daysSinceDelivery: number;
  customerYears: number;
}

export type RefundDecision = "approve" | "ask-manager" | "store-credit" | "reject";
