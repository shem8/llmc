import { type Customer } from "../models/customer";
import { type Order } from "../models/order";
import { discount } from "./discount";
import { shipping } from "./shipping";

export function orderTotal(customer: Customer, order: Order): number {
  const totalWithShipping = order.total + shipping(order);
  const finalTotal = totalWithShipping - discount(customer, order);
  return finalTotal;
}
