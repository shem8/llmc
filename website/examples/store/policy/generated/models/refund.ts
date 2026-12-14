export interface Refund {
  amount: number;
  damaged: boolean;
  days: number;
}

export type Decision = "approve" | "ask-manager" | "reject";
