export function coffeePrice(coffee: number, price: number): number {
  if (coffee % 8 === 0) {
    return 0;
  }
  return price;
}
