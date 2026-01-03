export interface Product {
  id: string;
  name: string;
  price: number;
  original_price: number | null;
  image: string;
  images: string[];
  description: string;
  details: string[];
  category: string;
  brand: string;
  color: string;
  sizes: string[];
  in_stock: boolean;
  featured: boolean;
  created_at: string;
  updated_at: string;
}
