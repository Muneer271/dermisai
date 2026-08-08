-- ============================================================
-- Supabase Schema for Indian Skincare Product Catalog
-- Run this in Supabase SQL Editor (all at once)
-- ============================================================

-- ─── Drop existing tables (clean slate) ─────────────────────
DROP TABLE IF EXISTS product_tags CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS tags CASCADE;
DROP TABLE IF EXISTS brands CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS update_category_product_count() CASCADE;

-- ─── Categories ─────────────────────────────────────────────
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    product_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_categories_slug ON categories(slug);
CREATE INDEX idx_categories_parent ON categories(parent_id);

-- ─── Brands ─────────────────────────────────────────────────
CREATE TABLE brands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    country TEXT DEFAULT 'India',
    logo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_brands_slug ON brands(slug);

-- ─── Tags ───────────────────────────────────────────────────
CREATE TABLE tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tags_slug ON tags(slug);

-- ─── Products (without generated column first) ──────────────
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    short_description TEXT,
    price NUMERIC(10, 2),
    original_price NUMERIC(10, 2),
    currency TEXT DEFAULT 'INR',
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    brand_id UUID REFERENCES brands(id) ON DELETE SET NULL,
    image_url TEXT,
    image_urls TEXT[],
    product_url TEXT,
    skin_type TEXT[],
    concerns TEXT[],
    ingredients TEXT[],
    key_ingredients TEXT[],
    rating NUMERIC(3, 2),
    review_count INT DEFAULT 0,
    stock INT DEFAULT 100,
    is_active BOOLEAN DEFAULT true,
    is_featured BOOLEAN DEFAULT false,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Add search_vector column AFTER table creation ──────────
ALTER TABLE products ADD COLUMN search_vector TSVECTOR;

-- ─── Populate search_vector for existing rows ───────────────
UPDATE products SET search_vector = 
    setweight(to_tsvector('english', COALESCE(name, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(description, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(short_description, '')), 'C') ||
    setweight(to_tsvector('english', COALESCE(array_to_string(skin_type, ' '), '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(array_to_string(concerns, ' '), '')), 'B');

-- ─── Create a trigger function to maintain search_vector ────
CREATE OR REPLACE FUNCTION products_search_vector_update() RETURNS TRIGGER AS $$
BEGIN
    NEW.search_vector := 
        setweight(to_tsvector('english', COALESCE(NEW.name, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(NEW.description, '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(NEW.short_description, '')), 'C') ||
        setweight(to_tsvector('english', COALESCE(array_to_string(NEW.skin_type, ' '), '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(array_to_string(NEW.concerns, ' '), '')), 'B');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ─── Trigger to auto-update search_vector ───────────────────
CREATE TRIGGER products_search_vector_trigger
    BEFORE INSERT OR UPDATE ON products
    FOR EACH ROW
    EXECUTE FUNCTION products_search_vector_update();

-- ─── Full-text search index ─────────────────────────────────
CREATE INDEX idx_products_search ON products USING GIN(search_vector);
CREATE INDEX idx_products_slug ON products(slug);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_brand ON products(brand_id);
CREATE INDEX idx_products_skin_type ON products USING GIN(skin_type);
CREATE INDEX idx_products_concerns ON products USING GIN(concerns);
CREATE INDEX idx_products_active ON products(is_active);

-- ─── Product-Tag Junction ───────────────────────────────────
CREATE TABLE product_tags (
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    tag_id UUID REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (product_id, tag_id)
);

CREATE INDEX idx_product_tags_product ON product_tags(product_id);
CREATE INDEX idx_product_tags_tag ON product_tags(tag_id);

-- ─── Reviews ────────────────────────────────────────────────
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    rating INT CHECK (rating >= 1 AND rating <= 5),
    title TEXT,
    comment TEXT,
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_reviews_product ON reviews(product_id);
CREATE INDEX idx_reviews_user ON reviews(user_id);

-- ─── Row Level Security ─────────────────────────────────────
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Public read access for catalog
CREATE POLICY "Allow public read access on categories" ON categories FOR SELECT USING (true);
CREATE POLICY "Allow public read access on brands" ON brands FOR SELECT USING (true);
CREATE POLICY "Allow public read access on tags" ON tags FOR SELECT USING (true);
CREATE POLICY "Allow public read access on products" ON products FOR SELECT USING (is_active = true);
CREATE POLICY "Allow public read access on product_tags" ON product_tags FOR SELECT USING (true);
CREATE POLICY "Allow public read access on reviews" ON reviews FOR SELECT USING (true);

-- Authenticated users can create reviews
CREATE POLICY "Allow authenticated users to create reviews" ON reviews 
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- ─── Updated At Trigger ─────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_brands_updated_at BEFORE UPDATE ON brands
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON reviews
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─── Product Count Trigger ──────────────────────────────────
CREATE OR REPLACE FUNCTION update_category_product_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE categories SET product_count = product_count + 1 WHERE id = NEW.category_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE categories SET product_count = product_count - 1 WHERE id = OLD.category_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_category_product_count_insert
    AFTER INSERT ON products FOR EACH ROW
    EXECUTE FUNCTION update_category_product_count();

CREATE TRIGGER update_category_product_count_delete
    AFTER DELETE ON products FOR EACH ROW
    EXECUTE FUNCTION update_category_product_count();

-- ─── Seed Categories ────────────────────────────────────────
INSERT INTO categories (name, slug, description) VALUES
    ('Moisturizers', 'moisturizers', 'Face and body moisturizers for all skin types'),
    ('Cleansers', 'cleansers', 'Face washes, foaming cleansers, and micellar waters'),
    ('Sunscreens', 'sunscreens', 'UV protection products with SPF'),
    ('Serums', 'serums', 'Concentrated treatment serums'),
    ('Toners', 'toners', 'Balancing and hydrating toners'),
    ('Exfoliants', 'exfoliants', 'Chemical and physical exfoliants'),
    ('Eye Care', 'eye-care', 'Eye creams and treatments'),
    ('Body Care', 'body-care', 'Body lotions, oils, and treatments'),
    ('Lip Care', 'lip-care', 'Lip balms and treatments'),
    ('Face Masks', 'face-masks', 'Sheet masks, clay masks, and sleeping masks'),
    ('Acne Treatment', 'acne-treatment', 'Spot treatments and acne solutions'),
    ('Hair Care', 'hair-care', 'Shampoos, conditioners, and treatments'),
    ('Makeup Removers', 'makeup-removers', 'Cleansing oils and makeup removers'),
    ('Face Oils', 'face-oils', 'Facial oils and oil-based serums'),
    ('Night Creams', 'night-creams', 'Overnight repair and hydration creams')
ON CONFLICT (slug) DO NOTHING;
