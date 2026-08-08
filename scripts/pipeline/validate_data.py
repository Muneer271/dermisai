"""
Validation script for product catalog data.
Checks for missing fields, incorrect mappings, and data integrity.
"""

import os
import json
import logging
from pathlib import Path
from typing import List, Dict, Any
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

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

CLEANED_PRODUCTS_PATH = Path("data/cleaned/products_cleaned.json")
ENRICHED_PRODUCTS_PATH = Path("data/cleaned/products_enriched.json")


def validate_local_data(products: List[Dict]) -> Dict[str, Any]:
    """Validate cleaned local data before upload."""
    logger.info("=" * 60)
    logger.info("VALIDATING LOCAL PRODUCT DATA")
    logger.info("=" * 60)
    
    issues = {
        'missing_name': 0,
        'missing_slug': 0,
        'missing_description': 0,
        'missing_image_url': 0,
        'missing_category': 0,
        'invalid_price': 0,
        'duplicate_slugs': [],
        'empty_concerns': 0,
        'empty_skin_types': 0,
    }
    
    slugs_seen = set()
    
    for i, product in enumerate(products):
        # Check required fields
        if not product.get('name'):
            issues['missing_name'] += 1
        
        if not product.get('slug'):
            issues['missing_slug'] += 1
        else:
            if product['slug'] in slugs_seen:
                issues['duplicate_slugs'].append(product['slug'])
            slugs_seen.add(product['slug'])
        
        if not product.get('description'):
            issues['missing_description'] += 1
        
        if not product.get('image_url'):
            issues['missing_image_url'] += 1
        
        if not product.get('category'):
            issues['missing_category'] += 1
        
        # Validate price if present
        price = product.get('price')
        if price is not None:
            try:
                float(price)
            except (ValueError, TypeError):
                issues['invalid_price'] += 1
        
        # Check optional fields
        if not product.get('concerns'):
            issues['empty_concerns'] += 1
        
        if not product.get('skin_type') or product.get('skin_type') == ['all']:
            issues['empty_skin_types'] += 1
    
    # Print results
    logger.info(f"Total products validated: {len(products)}")
    logger.info(f"Issues found:")
    for issue, count in issues.items():
        if isinstance(count, list):
            if count:
                logger.info(f"  {issue}: {len(count)} duplicates - {count[:5]}...")
        elif count > 0:
            logger.info(f"  {issue}: {count}")
    
    total_issues = sum(v for v in issues.values() if isinstance(v, int))
    logger.info(f"Total issues: {total_issues}")
    
    return issues


def validate_database_data() -> Dict[str, Any]:
    """Validate data in Supabase database."""
    logger.info("=" * 60)
    logger.info("VALIDATING DATABASE DATA")
    logger.info("=" * 60)
    
    results = {}
    
    # Check table counts
    tables = ['categories', 'brands', 'products', 'tags', 'product_tags']
    for table in tables:
        try:
            result = supabase.table(table).select('count').execute()
            count = result.data[0]['count'] if result.data else 0
            results[table] = count
            logger.info(f"{table}: {count} records")
        except Exception as e:
            logger.error(f"Error checking {table}: {e}")
            results[table] = -1
    
    # Check for orphaned products (no category)
    try:
        orphaned = supabase.table('products').select('id, name').is_('category_id', 'null').execute()
        if orphaned.data:
            logger.warning(f"Found {len(orphaned.data)} products without category")
            logger.warning(f"Sample: {[p['name'] for p in orphaned.data[:5]]}")
        else:
            logger.info("✓ All products have categories")
    except Exception as e:
        logger.error(f"Error checking orphaned products: {e}")
    
    # Check for products without images
    try:
        no_images = supabase.table('products').select('id, name').eq('image_url', '').execute()
        if no_images.data:
            logger.warning(f"Found {len(no_images.data)} products without images")
        else:
            logger.info("✓ All products have images")
    except Exception as e:
        logger.error(f"Error checking products without images: {e}")
    
    # Check for duplicate slugs
    try:
        duplicates = supabase.rpc('check_duplicate_slugs').execute()
        if duplicates.data:
            logger.warning(f"Found duplicate slugs: {duplicates.data}")
        else:
            logger.info("✓ No duplicate slugs")
    except Exception as e:
        logger.info("Skipping duplicate slug check (RPC not available)")
    
    # Sample product query
    try:
        sample = supabase.table('products').select(
            'name, description, price, image_url, category_id, brand_id'
        ).limit(3).execute()
        
        if sample.data:
            logger.info("\nSample products:")
            for p in sample.data:
                logger.info(f"  - {p['name'][:50]}... (price: {p.get('price', 'N/A')})")
        else:
            logger.warning("No products found in database")
    except Exception as e:
        logger.error(f"Error fetching sample products: {e}")
    
    return results


def run_sample_queries():
    """Run sample queries to validate usability."""
    logger.info("=" * 60)
    logger.info("RUNNING SAMPLE QUERIES")
    logger.info("=" * 60)
    
    # Query 1: Products by category
    try:
        result = supabase.table('products').select(
            'name, category_id, brands(name)'
        ).limit(5).execute()
        
        if result.data:
            logger.info("Query 1 - Products with brand info:")
            for p in result.data:
                brand_name = p.get('brands', {}).get('name', 'Unknown') if p.get('brands') else 'Unknown'
                logger.info(f"  {p['name'][:40]}... - {brand_name}")
    except Exception as e:
        logger.error(f"Query 1 failed: {e}")
    
    # Query 2: Products by skin type
    try:
        result = supabase.table('products').select('name, skin_type').contains('skin_type', ['oily']).limit(5).execute()
        
        if result.data:
            logger.info("\nQuery 2 - Products for oily skin:")
            for p in result.data:
                logger.info(f"  {p['name'][:40]}... - {p.get('skin_type', [])}")
    except Exception as e:
        logger.error(f"Query 2 failed: {e}")
    
    # Query 3: Full-text search
    try:
        result = supabase.table('products').select('name, description').text_search('search_vector', 'moisturizer').limit(3).execute()
        
        if result.data:
            logger.info("\nQuery 3 - Full-text search for 'moisturizer':")
            for p in result.data:
                logger.info(f"  {p['name'][:40]}...")
    except Exception as e:
        logger.error(f"Query 3 failed: {e}")


def main():
    """Main validation pipeline."""
    logger.info("=" * 60)
    logger.info("PRODUCT CATALOG VALIDATION")
    logger.info("=" * 60)
    
    # Validate local data
    if CLEANED_PRODUCTS_PATH.exists():
        with open(CLEANED_PRODUCTS_PATH, 'r', encoding='utf-8') as f:
            products = json.load(f)
        
        local_issues = validate_local_data(products)
    else:
        logger.warning(f"Cleaned products file not found: {CLEANED_PRODUCTS_PATH}")
    
    # Validate database data
    db_results = validate_database_data()
    
    # Run sample queries
    run_sample_queries()
    
    # Final summary
    logger.info("=" * 60)
    logger.info("VALIDATION SUMMARY")
    logger.info("=" * 60)
    logger.info(f"Database records: {db_results}")
    
    logger.info("=" * 60)
    logger.info("Validation complete!")
    logger.info("=" * 60)


if __name__ == "__main__":
    main()
