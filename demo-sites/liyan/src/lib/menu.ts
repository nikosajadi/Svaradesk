// Made-up menu. Prices in SEK.

export type MenuItem = { name: string; price: number; note?: string; vegan?: boolean };
export type MenuSection = { title: string; items: MenuItem[] };

export const menu: MenuSection[] = [
  {
    title: "Coffee",
    items: [
      { name: "Brewed coffee", price: 35, note: "Free refill", vegan: true },
      { name: "Espresso", price: 32, vegan: true },
      { name: "Cappuccino", price: 45, note: "Oat milk at no extra cost" },
      { name: "Cardamom latte", price: 52, note: "Oat milk at no extra cost" },
    ],
  },
  {
    title: "Tea and more",
    items: [
      { name: "Green tea", price: 35, vegan: true },
      { name: "Chai", price: 48 },
      { name: "Hot chocolate", price: 45 },
    ],
  },
  {
    title: "Pastries",
    items: [
      { name: "Cardamom bun", price: 38 },
      { name: "Cinnamon bun", price: 36 },
      { name: "Vegan apple cake", price: 45, vegan: true },
      { name: "Carrot cake", price: 48 },
    ],
  },
  {
    title: "Lunch",
    items: [
      { name: "Soup of the day with bread", price: 115, note: "Weekdays 11-14" },
      { name: "Halloumi sandwich", price: 105 },
      { name: "Hummus and roasted vegetable sandwich", price: 98, vegan: true },
    ],
  },
];
