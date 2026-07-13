export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function formatPrice(paise: number) {
  return `₹${(paise / 100).toFixed(0)}`;
}
