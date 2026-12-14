import { type Customer } from "../models/customer";
import { type Order } from "../models/order";
import { orderTotal } from "./orderTotal";

export function receipt(customer: Customer, order: Order): string {
  const total = orderTotal(customer, order);
  return `Thank you, ${customer.name}. You paid $${total.toFixed(2)}.`;
}
