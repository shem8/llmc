import { type Customer } from "../models/customer";

export function loyalty(customer: Customer): boolean {
  return customer.years >= 2;
}
