import { type Customer } from "../models/customer";
import { type Order } from "../models/order";
import { loyalty } from "./loyalty";

export function discount(customer: Customer, order: Order): number {
  if (loyalty(customer)) {
    return order.total * 0.1;
  }
  return 0;
}
