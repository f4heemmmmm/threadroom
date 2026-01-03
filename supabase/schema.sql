-- =============================================
-- THREADROOM DATABASE SCHEMA
-- Run this in Supabase SQL Editor
-- =============================================

-- Drop existing table if you need to recreate
-- drop table if exists public.products;

-- =============================================
-- 1. PRODUCTS TABLE
-- =============================================

create table if not exists public.products (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  price numeric(10, 2) not null,
  original_price numeric(10, 2) default null,
  image text not null,
  images text[] default '{}',
  description text not null,
  details text[] default '{}',
  category text not null,
  brand text not null,
  color text not null,
  sizes text[] default '{}',
  in_stock boolean default true,
  featured boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security
alter table public.products enable row level security;

-- Policy: Anyone can read products (public catalog)
create policy "Products are viewable by everyone"
  on public.products for select
  using (true);

-- Policy: Only admins can insert products
create policy "Admins can insert products"
  on public.products for insert
  with check (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role = 'admin'
    )
  );

-- Policy: Only admins can update products
create policy "Admins can update products"
  on public.products for update
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role = 'admin'
    )
  );

-- Policy: Only admins can delete products
create policy "Admins can delete products"
  on public.products for delete
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role = 'admin'
    )
  );

-- Create indexes
create index if not exists products_category_idx on public.products(category);
create index if not exists products_brand_idx on public.products(brand);
create index if not exists products_featured_idx on public.products(featured);

-- Create updated_at trigger
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

drop trigger if exists on_products_updated on public.products;
create trigger on_products_updated
  before update on public.products
  for each row execute procedure public.handle_updated_at();

-- =============================================
-- 2. INSERT REALISTIC MOCK PRODUCTS
-- =============================================

insert into public.products (
  name, price, original_price, image, images, description, details,
  category, brand, color, sizes, in_stock, featured
) values
  (
    'oversized wool blend coat',
    389.00,
    null,
    'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800&q=80',
    array[
      'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800&q=80',
      'https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=800&q=80'
    ],
    'A timeless oversized coat crafted from a premium wool blend. Features a relaxed silhouette with dropped shoulders, notched lapels, and a double-breasted front closure. Fully lined with interior pockets.',
    array[
      '70% Wool, 20% Polyamide, 10% Cashmere',
      'Dry clean only',
      'Made in Italy',
      'Model is 5''10" wearing size S'
    ],
    'outerwear',
    'the row',
    'camel',
    array['XS', 'S', 'M', 'L', 'XL'],
    true,
    true
  ),
  (
    'vintage wash denim jacket',
    245.00,
    289.00,
    'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&q=80',
    array[
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&q=80',
      'https://images.unsplash.com/photo-1495105787522-5334e3ffa0ef?w=800&q=80'
    ],
    'Classic trucker jacket in heavyweight Japanese selvedge denim with a distinctive vintage wash. Features authentic wear patterns, copper hardware, and adjustable side tabs for a customized fit.',
    array[
      '100% Japanese Selvedge Cotton Denim (14oz)',
      'Machine wash cold, hang dry',
      'Made in Japan',
      'Relaxed fit - consider sizing down for a closer fit'
    ],
    'outerwear',
    'orslow',
    'washed indigo',
    array['1', '2', '3', '4', '5'],
    true,
    true
  ),
  (
    'cashmere crewneck sweater',
    295.00,
    null,
    'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&q=80',
    array[
      'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&q=80',
      'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800&q=80'
    ],
    'Luxuriously soft crewneck sweater knitted from 100% Grade-A Mongolian cashmere. Features a relaxed fit with ribbed collar, cuffs, and hem. A wardrobe essential that gets softer with every wear.',
    array[
      '100% Grade-A Mongolian Cashmere',
      'Hand wash or dry clean',
      'Made in Scotland',
      '2-ply construction for durability'
    ],
    'knitwear',
    'johnstons of elgin',
    'oatmeal',
    array['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    true,
    true
  ),
  (
    'pleated wide-leg trousers',
    178.00,
    null,
    'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800&q=80',
    array[
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800&q=80',
      'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=800&q=80'
    ],
    'Elegant wide-leg trousers featuring a high rise and deep double pleats. Crafted from a fluid wool-blend fabric that drapes beautifully. Side pockets and a clean flat front.',
    array[
      '65% Wool, 35% Viscose',
      'Dry clean recommended',
      'Made in Portugal',
      'Rise: 12.5", Inseam: 32"'
    ],
    'bottoms',
    'lemaire',
    'charcoal',
    array['24', '26', '28', '30', '32', '34'],
    true,
    false
  ),
  (
    'silk charmeuse blouse',
    265.00,
    null,
    'https://images.unsplash.com/photo-1564257631407-4deb1f99d992?w=800&q=80',
    array[
      'https://images.unsplash.com/photo-1564257631407-4deb1f99d992?w=800&q=80',
      'https://images.unsplash.com/photo-1551163943-3f6a855d1153?w=800&q=80'
    ],
    'Luxurious blouse in fluid silk charmeuse with a subtle sheen. Features a relaxed fit, concealed button placket, and French seams throughout. Perfect for layering or worn on its own.',
    array[
      '100% Mulberry Silk (19 Momme)',
      'Dry clean only',
      'Made in France',
      'Mother of pearl buttons'
    ],
    'tops',
    'equipment',
    'ivory',
    array['XS', 'S', 'M', 'L'],
    true,
    true
  ),
  (
    'leather chelsea boots',
    425.00,
    null,
    'https://images.unsplash.com/photo-1638247025967-b4e38f787b76?w=800&q=80',
    array[
      'https://images.unsplash.com/photo-1638247025967-b4e38f787b76?w=800&q=80',
      'https://images.unsplash.com/photo-1605812860427-4024433a70fd?w=800&q=80'
    ],
    'Classic Chelsea boots handcrafted from premium calfskin leather using traditional Goodyear welt construction. Features elastic side panels, pull tabs, and a stacked leather heel. Built to last a lifetime.',
    array[
      'Upper: 100% Calfskin Leather',
      'Sole: Leather with rubber heel tip',
      'Goodyear welted construction',
      'Made in England',
      'Can be resoled'
    ],
    'footwear',
    'r.m. williams',
    'chestnut',
    array['7', '8', '9', '10', '11', '12', '13'],
    true,
    true
  ),
  (
    'oxford button-down shirt',
    145.00,
    null,
    'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&q=80',
    array[
      'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&q=80',
      'https://images.unsplash.com/photo-1621072156002-e2fccdc0b176?w=800&q=80'
    ],
    'The quintessential oxford cloth button-down shirt in a crisp yet soft Japanese fabric. Features a relaxed fit, unlined collar, box pleat back, and locker loop. Garment washed for a lived-in feel.',
    array[
      '100% Japanese Oxford Cotton',
      'Machine wash cold, tumble dry low',
      'Made in USA',
      'Single needle stitching throughout'
    ],
    'tops',
    'gitman vintage',
    'white',
    array['S', 'M', 'L', 'XL', 'XXL'],
    true,
    false
  ),
  (
    'merino wool cardigan',
    225.00,
    275.00,
    'https://images.unsplash.com/photo-1638718179498-3d2f1e5b8c65?w=800&q=80',
    array[
      'https://images.unsplash.com/photo-1638718179498-3d2f1e5b8c65?w=800&q=80',
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&q=80'
    ],
    'Lightweight V-neck cardigan knitted from extra-fine Australian merino wool. Features mother of pearl buttons, ribbed cuffs and hem, and a relaxed fit perfect for layering in any season.',
    array[
      '100% Extra-fine Merino Wool (18.5 micron)',
      'Hand wash or dry clean',
      'Made in Italy',
      'Mother of pearl buttons'
    ],
    'knitwear',
    'sunspel',
    'navy',
    array['S', 'M', 'L', 'XL'],
    true,
    false
  ),
  (
    'raw selvedge denim',
    198.00,
    null,
    'https://images.unsplash.com/photo-1542272604-787c3835535d?w=800&q=80',
    array[
      'https://images.unsplash.com/photo-1542272604-787c3835535d?w=800&q=80',
      'https://images.unsplash.com/photo-1582552938357-32b906df40cb?w=800&q=80'
    ],
    'Unwashed selvedge denim jeans that will develop unique fading patterns over time. Cut in a classic straight leg silhouette with a mid-rise. Chain-stitched hems and copper rivets throughout.',
    array[
      '100% Zimbabwean Cotton Selvedge Denim (13.5oz)',
      'Do not wash for first 6 months for best fading',
      'Made in Japan',
      'Sanforized - minimal shrinkage',
      'Red selvedge ID'
    ],
    'bottoms',
    'pure blue japan',
    'raw indigo',
    array['28', '29', '30', '31', '32', '33', '34', '36'],
    true,
    true
  ),
  (
    'tailored sport coat',
    545.00,
    null,
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&q=80',
    array[
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&q=80',
      'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=800&q=80'
    ],
    'Impeccably tailored sport coat in lightweight wool hopsack. Features a soft shoulder construction, patch pockets, and half-canvas lining for a refined yet relaxed silhouette. Perfect dressed up or down.',
    array[
      '100% Wool Hopsack (9oz)',
      'Dry clean only',
      'Made in Italy',
      'Half-canvas construction',
      'Unstructured shoulder'
    ],
    'outerwear',
    'boglioli',
    'stone',
    array['46', '48', '50', '52', '54'],
    true,
    false
  );

-- =============================================
-- VERIFICATION QUERY
-- =============================================
-- select id, name, brand, price, category, featured from public.products order by created_at;
