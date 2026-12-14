import { type Order } from "../models/order";

export function shipping(order: Order): number {
  let cost = 0;

  if (order.total < 50 || order.abroad) {
    cost += order.abroad ? 12 : 5;
  }

  if (order.fragile) {
    cost += 3;
  }

  return cost;
}
