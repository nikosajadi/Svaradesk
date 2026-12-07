// Made-up products. Every product has a photo now. The drawings in
// ProductPicture stay as a fallback for a product without one.
//
// Photos are free photos from Unsplash, saved in public/products:
// wool-sweater.jpg  https://unsplash.com/photos/g3AwbdZut70
// rain-jacket.jpg   https://unsplash.com/photos/85zx4h9BYQc
// linen-shirt.jpg   https://unsplash.com/photos/S4f4apZd-hA
// chinos.jpg        https://unsplash.com/photos/lBi04ECUJfw
// beanie.jpg        https://unsplash.com/photos/VYcBx7fqz24
// parka.jpg         https://unsplash.com/photos/r2aIC37ijAc
// tee.jpg           https://unsplash.com/photos/8ACmRoleM24
// scarf.jpg         https://unsplash.com/photos/tYVIPf0wN1s

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  colors: string[];
  // File name in public/products
  photo?: string;
  // Shown when you hover over the card
  sizes: string[];
};

const TOPS = ["XS", "S", "M", "L", "XL"];

export const products: Product[] = [
  { id: "wool-sweater", name: "Fjord wool sweater", category: "Knitwear", price: 899, colors: ["#1f4e79", "#c9b79c"], photo: "wool-sweater.jpg", sizes: ["S", "M", "L", "XL"] },
  { id: "rain-jacket", name: "Harbour rain jacket", category: "Outerwear", price: 1299, colors: ["#d4a017", "#2f3e46"], photo: "rain-jacket.jpg", sizes: ["S", "M", "L", "XL", "XXL"] },
  { id: "linen-shirt", name: "Linen shirt", category: "Shirts", price: 549, colors: ["#e8e4d9", "#7a9cb8"], photo: "linen-shirt.jpg", sizes: TOPS },
  { id: "chinos", name: "Everyday chinos", category: "Trousers", price: 699, colors: ["#b8a07e", "#3d405b"], photo: "chinos.jpg", sizes: ["W30", "W32", "W34", "W36"] },
  { id: "beanie", name: "Ribbed beanie", category: "Accessories", price: 249, colors: ["#8d3b3b", "#4a5759"], photo: "beanie.jpg", sizes: ["One size"] },
  { id: "parka", name: "Winter parka", category: "Outerwear", price: 2199, colors: ["#344e41", "#1b263b"], photo: "parka.jpg", sizes: ["S", "M", "L", "XL"] },
  { id: "tee", name: "Organic cotton tee", category: "Shirts", price: 199, colors: ["#f5f3ee", "#22333b"], photo: "tee.jpg", sizes: TOPS },
  { id: "scarf", name: "Lambswool scarf", category: "Accessories", price: 399, colors: ["#a3b18a", "#6b705c"], photo: "scarf.jpg", sizes: ["One size"] },
];

export const formatPrice = (sek: number) => `${sek.toLocaleString("sv-SE")} SEK`;
