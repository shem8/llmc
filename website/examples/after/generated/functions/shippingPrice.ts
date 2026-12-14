export function shippingPrice(
  total: number,
  abroad: boolean,
  fragile: boolean,
): number {
  let price = 0;

  if (total < 50 || abroad) {
    price = abroad ? 12 : 5;
  }

  if (fragile) {
    price += 3;
  }

  return price;
}
