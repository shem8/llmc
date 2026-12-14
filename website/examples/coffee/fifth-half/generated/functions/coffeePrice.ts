export function coffeePrice(coffee: number, price: number): number {
  if (coffee % 5 === 0) {
    return price / 2;
  }
  return price;
}
