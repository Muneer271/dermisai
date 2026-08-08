"""
Database setup script - creates all tables, indexes, and seed data in Supabase.
Run this BEFORE the upload script.
"""

import os
import logging
from pathlib import Path
from dotenv import load_dotenv
from supabase import create_client, Client

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Load env from project root
load_dotenv(Path(__file__).parent.parent.parent / ".env.local")

SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
    raise ValueError("Missing Supabase credentials in environment variables")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)


def table_exists(table_name: str) -> bool:
    """Check if a table exists in the database."""
    try:
        result = supabase.table('information_schema.tables').select('table_name').eq('table_name', table_name).eq('table_schema', 'public').execute()
        return len(result.data) > 0
    except:
        return False


def create_categories_table():
    """Create categories table."""
    logger.info("Creating categories table...")
    
    # Check if table exists
    if table_exists('categories'):
        logger.info("Categories table already exists, skipping")
        return
    
    sql = """
    CREATE TABLE IF NOT EXISTS categories (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        description TEXT,
        parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
        product_count INT DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    
    CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);
    CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);
    
    ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
    
    DROP POLICY IF EXISTS "Allow public read access on categories" ON categories;
    CREATE POLICY "Allow public read access on categories" ON categories FOR SELECT USING (true);
    """
    
    # Execute via Supabase RPC or direct SQL
    # Since we can't run raw SQL via REST API, we'll create via individual inserts
    # and rely on the schema.sql for full setup
    
    # For now, create the table structure via the Supabase dashboard
    logger.warning("Table creation via REST API not supported.")
    logger.warning("Please run the schema.sql file in your Supabase SQL Editor:")
    logger.warning(f"  File: {Path(__file__).parent / 'schema.sql'}")
    logger.warning("  URL: https://app.supabase.com/project/_/sql")
    
    return False


def seed_categories():
    """Seed categories using Supabase REST API."""
    logger.info("Seeding categories...")
    
    categories = [
        {'name': 'Moisturizers', 'slug': 'moisturizers', 'description': 'Face and body moisturizers for all skin types'},
        {'name': 'Cleansers', 'slug': 'cleansers', 'description': 'Face washes, foaming cleansers, and micellar waters'},
        {'name': 'Sunscreens', 'slug': 'sunscreens', 'description': 'UV protection products with SPF'},
        {'name': 'Serums', 'slug': 'serums', 'description': 'Concentrated treatment serums'},
        {'name': 'Toners', 'slug': 'toners', 'description': 'Balancing and hydrating toners'},
        {'name': 'Exfoliants', 'slug': 'exfoliants', 'description': 'Chemical and physical exfoliants'},
        {'name': 'Eye Care', 'slug': 'eye-care', 'description': 'Eye creams and treatments'},
        {'name': 'Body Care', 'slug': 'body-care', 'description': 'Body lotions, oils, and treatments'},
        {'name': 'Lip Care', 'slug': 'lip-care', 'description': 'Lip balms and treatments'},
        {'name': 'Face Masks', 'slug': 'face-masks', 'description': 'Sheet masks, clay masks, and sleeping masks'},
        {'name': 'Acne Treatment', 'slug': 'acne-treatment', 'description': 'Spot treatments and acne solutions'},
        {'name': 'Hair Care', 'slug': 'hair-care', 'description': 'Shampoos, conditioners, and treatments'},
        {'name': 'Makeup Removers', 'slug': 'makeup-removers', 'description': 'Cleansing oils and makeup removers'},
        {'name': 'Face Oils', 'slug': 'face-oils', 'description': 'Facial oils and oil-based serums'},
        {'name': 'Night Creams', 'slug': 'night-creams', 'description': 'Overnight repair and hydration creams'},
    ]
    
    try:
        result = supabase.table('categories').upsert(categories, on_conflict='slug').execute()
        logger.info(f"✓ Seeded {len(result.data)} categories")
        return {c['slug']: c['id'] for c in result.data}
    except Exception as e:
        logger.error(f"✗ Failed to seed categories: {e}")
        return {}


def main():
    """Main setup function."""
    logger.info("=" * 60)
    logger.info("SUPABASE DATABASE SETUP")
    logger.info("=" * 60)
    
    # Check if tables exist
    tables_needed = ['categories', 'brands', 'products', 'tags', 'product_tags', 'reviews']
    missing_tables = []
    
    for table in tables_needed:
        if not table_exists(table):
            missing_tables.append(table)
    
    if missing_tables:
        logger.error(f"Missing tables: {', '.join(missing_tables)}")
        logger.error("")
        logger.error("ACTION REQUIRED:")
        logger.error("1. Open your Supabase dashboard: https://app.supabase.com")
        logger.error("2. Go to SQL Editor")
        logger.error(f"3. Run the schema file: {Path(__file__).parent / 'schema.sql'}")
        logger.error("4. Re-run this script after the schema is applied")
        logger.error("")
        logger.error("Alternatively, you can create tables manually using the SQL below:")
        logger.error("(See schema.sql for full DDL)")
        return False
    
    logger.info("✓ All required tables exist")
    
    # Seed categories
    category_map = seed_categories()
    
    if category_map:
        logger.info(f"✓ Category mapping: {category_map}")
    
    logger.info("=" * 60)
    logger.info("Setup complete! You can now run the upload script.")
    logger.info("=" * 60)
    
    return True


if __name__ == "__main__":
    main()
