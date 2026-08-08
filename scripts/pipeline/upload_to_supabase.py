"""
Batch upload script for cleaned product data to Supabase.
Handles error retries, logging, and validation.
"""

import os
import json
import time
import logging
from pathlib import Path
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

try:
    from supabase import create_client, Client
except ImportError:
    print("Installing supabase package...")
    import subprocess
    subprocess.check_call(["pip", "install", "supabase"])
    from supabase import create_client, Client

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ─── Configuration ────────────────────────────────────────────
load_dotenv(Path(__file__).parent.parent.parent / ".env.local")

SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
    raise ValueError("Missing Supabase credentials in environment variables")

# Initialize Supabase client
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

# File paths
CLEANED_PRODUCTS_PATH = Path("data/cleaned/products_cleaned.json")
CLEANED_CATEGORIES_PATH = Path("data/cleaned/categories.json")
CLEANED_BRANDS_PATH = Path("data/cleaned/brands.json")

# Batch settings
BATCH_SIZE = 50
MAX_RETRIES = 3
RETRY_DELAY = 2  # seconds


def load_json(path: Path) -> List[Dict]:
    """Load JSON data from file."""
    with open(path, 'r', encoding='utf-8') as f:
        return json.load(f)


def upsert_with_retries(table: str, data: Dict, retries: int = MAX_RETRIES) -> Optional[Dict]:
    """Upsert data with retry logic."""
    for attempt in range(retries):
        try:
            result = supabase.table(table).upsert(data, on_conflict='slug').execute()
            return result.data[0] if result.data else None
        except Exception as e:
            logger.warning(f"Attempt {attempt + 1} failed for {table}: {e}")
            if attempt < retries - 1:
                time.sleep(RETRY_DELAY * (attempt + 1))  # Exponential backoff
            else:
                logger.error(f"All retries exhausted for {table}")
                raise


def batch_upsert(table: str, data_list: List[Dict], batch_size: int = BATCH_SIZE) -> List[Dict]:
    """Upload data in batches with error handling."""
    results = []
    errors = []
    
    for i in range(0, len(data_list), batch_size):
        batch = data_list[i:i + batch_size]
        batch_num = (i // batch_size) + 1
        total_batches = (len(data_list) + batch_size - 1) // batch_size
        
        logger.info(f"Uploading batch {batch_num}/{total_batches} to {table} ({len(batch)} records)")
        
        try:
            result = supabase.table(table).upsert(batch, on_conflict='slug').execute()
            if result.data:
                results.extend(result.data)
                logger.info(f"  ✓ Successfully uploaded {len(result.data)} records")
        except Exception as e:
            logger.error(f"  ✗ Batch {batch_num} failed: {e}")
            errors.append({"batch": batch_num, "error": str(e), "data": batch})
            
            # Try individual records for failed batch
            logger.info("  Attempting individual record upload for failed batch...")
            for record in batch:
                try:
                    result = supabase.table(table).upsert(record, on_conflict='slug').execute()
                    if result.data:
                        results.extend(result.data)
                except Exception as record_err:
                    logger.error(f"    ✗ Failed to upload record: {record.get('name', 'unknown')} - {record_err}")
                    errors.append({"record": record.get('name', 'unknown'), "error": str(record_err)})
    
    return results, errors


def upload_categories(categories: List[Dict]) -> Dict[str, str]:
    """Upload categories and return mapping of slug -> id."""
    logger.info("=" * 60)
    logger.info("UPLOADING CATEGORIES")
    logger.info("=" * 60)
    
    results, errors = batch_upsert('categories', categories)
    
    # Build slug -> id mapping
    slug_to_id = {}
    for result in results:
        slug_to_id[result['slug']] = result['id']
    
    logger.info(f"Uploaded {len(results)} categories with {len(errors)} errors")
    return slug_to_id


def upload_brands(brands: List[Dict]) -> Dict[str, str]:
    """Upload brands and return mapping of slug -> id."""
    logger.info("=" * 60)
    logger.info("UPLOADING BRANDS")
    logger.info("=" * 60)
    
    results, errors = batch_upsert('brands', brands)
    
    # Build slug -> id mapping
    slug_to_id = {}
    for result in results:
        slug_to_id[result['slug']] = result['id']
    
    logger.info(f"Uploaded {len(results)} brands with {len(errors)} errors")
    return slug_to_id


def upload_products(products: List[Dict], category_map: Dict[str, str], brand_map: Dict[str, str]) -> tuple:
    """Upload products with foreign key references."""
    logger.info("=" * 60)
    logger.info("UPLOADING PRODUCTS")
    logger.info("=" * 60)
    
    # Map slugs to UUIDs
    products_for_upload = []
    skipped = 0
    
    for product in products:
        try:
            # Map category slug to UUID
            category_slug = product.get('category', '')
            category_id = category_map.get(category_slug)
            
            # Map brand slug to UUID
            brand_slug = product.get('brand', '')
            brand_map_slug = generate_slug(brand_slug) if brand_slug else None
            brand_id = brand_map.get(brand_map_slug) if brand_map_slug else None
            
            # Prepare product record for Supabase
            product_record = {
                'name': product['name'],
                'slug': product['slug'],
                'description': product.get('description', ''),
                'short_description': product.get('short_description', ''),
                'price': product.get('price'),
                'original_price': product.get('original_price'),
                'currency': 'INR',
                'category_id': category_id,
                'brand_id': brand_id,
                'image_url': product.get('image_url', ''),
                'image_urls': product.get('image_urls', []),
                'product_url': product.get('product_url', ''),
                'skin_type': product.get('skin_type', []),
                'concerns': product.get('concerns', []),
                'ingredients': product.get('ingredients', []),
                'key_ingredients': product.get('key_ingredients', []),
                'rating': product.get('rating'),
                'review_count': product.get('review_count', 0),
                'stock': product.get('stock', 100),
                'is_active': product.get('is_active', True),
                'is_featured': product.get('is_featured', False),
                'metadata': product.get('metadata', {}),
            }
            
            products_for_upload.append(product_record)
            
        except Exception as e:
            logger.warning(f"Skipping product '{product.get('name', 'unknown')}': {e}")
            skipped += 1
    
    logger.info(f"Prepared {len(products_for_upload)} products for upload ({skipped} skipped)")
    
    results, errors = batch_upsert('products', products_for_upload)
    
    logger.info(f"Uploaded {len(results)} products with {len(errors)} errors")
    return results, errors, skipped


def generate_slug(name: str) -> str:
    """Generate SEO-friendly slug from name."""
    import re
    import unicodedata
    
    slug = unicodedata.normalize('NFKD', name).encode('ASCII', 'ignore').decode('ASCII')
    slug = slug.lower().strip()
    slug = re.sub(r'[^a-z0-9\s-]', '', slug)
    slug = re.sub(r'\s+', '-', slug)
    slug = re.sub(r'-+', '-', slug)
    slug = slug.strip('-')
    return slug[:100]


def validate_upload():
    """Validate that data was uploaded correctly."""
    logger.info("=" * 60)
    logger.info("VALIDATING UPLOAD")
    logger.info("=" * 60)
    
    # Check categories
    cat_result = supabase.table('categories').select('count').execute()
    logger.info(f"Categories in database: {cat_result.data}")
    
    # Check brands
    brand_result = supabase.table('brands').select('count').execute()
    logger.info(f"Brands in database: {brand_result.data}")
    
    # Check products
    product_result = supabase.table('products').select('count').execute()
    logger.info(f"Products in database: {product_result.data}")
    
    # Sample query
    sample = supabase.table('products').select('name, category_id, brand_id').limit(5).execute()
    logger.info(f"Sample products: {sample.data}")


def main():
    """Main upload pipeline."""
    logger.info("=" * 60)
    logger.info("SUPABASE PRODUCT UPLOAD PIPELINE")
    logger.info("=" * 60)
    
    # Load cleaned data
    logger.info("Loading cleaned data...")
    products = load_json(CLEANED_PRODUCTS_PATH)
    categories = load_json(CLEANED_CATEGORIES_PATH)
    brands = load_json(CLEANED_BRANDS_PATH)
    
    logger.info(f"Loaded {len(products)} products, {len(categories)} categories, {len(brands)} brands")
    
    # Upload categories first
    category_map = upload_categories(categories)
    
    # Upload brands
    brand_map = upload_brands(brands)
    
    # Upload products with foreign key references
    results, errors, skipped = upload_products(products, category_map, brand_map)
    
    # Validate upload
    validate_upload()
    
    # Final summary
    logger.info("=" * 60)
    logger.info("UPLOAD SUMMARY")
    logger.info("=" * 60)
    logger.info(f"Categories uploaded: {len(category_map)}")
    logger.info(f"Brands uploaded: {len(brand_map)}")
    logger.info(f"Products uploaded: {len(results) if isinstance(results, list) else 'N/A'}")
    logger.info(f"Products skipped: {skipped}")
    logger.info(f"Errors encountered: {len(errors) if isinstance(errors, list) else 'N/A'}")
    
    if errors:
        logger.warning("\nError details:")
        for error in errors[:5]:  # Show first 5 errors
            logger.warning(f"  {error}")
    
    logger.info("=" * 60)
    logger.info("Upload pipeline completed!")
    logger.info("=" * 60)


if __name__ == "__main__":
    main()
