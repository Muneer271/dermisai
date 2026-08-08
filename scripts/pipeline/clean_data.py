"""
Data cleaning and transformation pipeline for Indian Skincare Dataset.
Reads raw CSV, cleans, normalizes, and outputs structured JSON for Supabase upload.
"""

import pandas as pd
import numpy as np
import re
import json
import unicodedata
from pathlib import Path
from typing import Dict, List, Tuple, Any
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ─── Configuration ────────────────────────────────────────────
RAW_CSV_PATH = Path(r"C:\Users\mttan\.cache\kagglehub\datasets\arushin4\indian-skincare-dataset\versions\16\Skinpro - Skinpro (3).csv")
OUTPUT_JSON_PATH = Path("data/cleaned/products_cleaned.json")
CATEGORIES_JSON_PATH = Path("data/cleaned/categories.json")
BRANDS_JSON_PATH = Path("data/cleaned/brands.json")

# Category mapping based on product concerns/types
CATEGORY_MAPPING = {
    'moisturizer': 'moisturizers',
    'moisturising': 'moisturizers',
    'cream': 'moisturizers',
    'lotion': 'moisturizers',
    'face wash': 'cleansers',
    'cleanser': 'cleansers',
    'foaming': 'cleansers',
    'cleansing': 'cleansers',
    'sunscreen': 'sunscreens',
    'spf': 'sunscreens',
    'uv': 'sunscreens',
    'serum': 'serums',
    'toner': 'toners',
    'exfoliant': 'exfoliants',
    'scrub': 'exfoliants',
    'peel': 'exfoliants',
    'eye': 'eye-care',
    'body': 'body-care',
    'lip': 'lip-care',
    'mask': 'face-masks',
    'acne': 'acne-treatment',
    'spot': 'acne-treatment',
    'oil': 'face-oils',
    'night': 'night-creams',
    'makeup remover': 'makeup-removers',
    'micellar': 'makeup-removers',
}

# Known Indian skincare brands
KNOWN_BRANDS = [
    'The Derma Co', 'Minimalist', 'Dot & Key', 'Plum', 'Mamaearth',
    'mCaffeine', 'Pilgrim', 'Re\'equil', 'Fixderma', 'Cipla',
    'Venusia', 'Sebamed', 'Cetaphil', 'Neutrogena', 'La Shield',
    'Bioderma', 'Aqualogica', 'Derma Co', 'Wishcare', 'Mcaffeine',
    'Sugar Cosmetics', 'Lakme', 'Himalaya', 'Forest Essentials',
    'Kama Ayurveda', 'Juicy Chemistry', 'Soulflower', 'Indulekha',
    'Biotique', 'Lotus Herbals', 'VLCC', 'Garnier', 'Nivea',
    'Olay', 'L\'Oreal', 'Ponds', 'Vaseline', 'Dove',
    'Saslic', 'Ahaglow', 'Episoft', 'Moisturex',
]


def normalize_string(s: str) -> str:
    """Normalize unicode strings and clean whitespace."""
    if pd.isna(s):
        return ""
    s = str(s).strip()
    s = unicodedata.normalize('NFKD', s).encode('ASCII', 'ignore').decode('ASCII')
    s = re.sub(r'\s+', ' ', s)
    return s


def extract_brand(product_name: str) -> Tuple[str, str]:
    """Extract brand name from product name. Returns (brand, product_without_brand)."""
    name = normalize_string(product_name)
    
    # Try to match known brands
    for brand in sorted(KNOWN_BRANDS, key=len, reverse=True):
        brand_normalized = normalize_string(brand)
        if brand_normalized.lower() in name.lower():
            # Remove brand from product name
            idx = name.lower().find(brand_normalized.lower())
            remaining = name[:idx] + name[idx + len(brand_normalized):]
            remaining = re.sub(r'^\s*[\-\|]\s*', '', remaining).strip()
            if not remaining:
                remaining = name
            return brand, remaining
    
    # Try to extract brand (first word(s) before common patterns)
    patterns = [
        r'^([A-Z][a-zA-Z\s]+?)\s+(?:\d+%|\d+x|for|with|spf)',
        r'^([A-Z][a-zA-Z\s]+?)\s+(?:cream|serum|wash|oil|lotion)',
    ]
    
    for pattern in patterns:
        match = re.match(pattern, name)
        if match:
            potential_brand = match.group(1).strip()
            if len(potential_brand.split()) <= 3:
                return potential_brand, name[len(potential_brand):].strip()
    
    return "Unknown", name


def categorize_product(skin_type: str, concern: str, product_name: str) -> str:
    """Determine product category from available fields."""
    text = f"{skin_type} {concern} {product_name}".lower()
    
    # Check for specific category keywords
    for keyword, category in CATEGORY_MAPPING.items():
        if keyword in text:
            return category
    
    return 'moisturizers'  # Default category


def parse_concerns(concern_str: str) -> List[str]:
    """Parse concerns string into a clean list."""
    if pd.isna(concern_str):
        return []
    
    concerns = str(concern_str).split(',')
    cleaned = []
    for c in concerns:
        c = normalize_string(c)
        if c and len(c) > 1:
            cleaned.append(c.lower())
    
    return list(set(cleaned))  # Remove duplicates


def parse_skin_types(skin_type_str: str) -> List[str]:
    """Parse skin type string into a clean list."""
    if pd.isna(skin_type_str):
        return []
    
    types = str(skin_type_str).replace(',', ' ').split()
    cleaned = []
    valid_types = {'oily', 'dry', 'combination', 'normal', 'sensitive'}
    
    for t in types:
        t = t.lower().strip()
        if t in valid_types:
            cleaned.append(t)
    
    return list(set(cleaned))


def generate_slug(name: str) -> str:
    """Generate SEO-friendly slug from product name."""
    slug = normalize_string(name).lower()
    slug = re.sub(r'[^a-z0-9\s-]', '', slug)
    slug = re.sub(r'\s+', '-', slug)
    slug = re.sub(r'-+', '-', slug)
    slug = slug.strip('-')
    return slug[:100]  # Limit slug length


def clean_url(url: str) -> str:
    """Clean and validate product URLs."""
    if pd.isna(url):
        return ""
    
    url = str(url).strip()
    
    # Remove tracking parameters
    if '?' in url:
        url = url.split('?')[0]
    
    # Remove trailing slashes
    url = url.rstrip('/')
    
    return url if url.startswith('http') else ""


def generate_short_description(product_name: str, concerns: List[str], skin_types: List[str]) -> str:
    """Generate a short product description from available data."""
    name = normalize_string(product_name)
    
    if concerns and skin_types:
        return f"Formulated for {', '.join(skin_types)} skin. Targets: {', '.join(concerns[:3])}."
    elif concerns:
        return f"Targets: {', '.join(concerns[:3])}."
    elif skin_types:
        return f"Suitable for {', '.join(skin_types)} skin types."
    else:
        return f"Quality skincare product: {name[:50]}."


def clean_dataset(df: pd.DataFrame) -> Tuple[pd.DataFrame, Dict, Dict]:
    """Main cleaning function. Returns (cleaned_df, categories_dict, brands_dict)."""
    logger.info(f"Starting data cleaning. Raw shape: {df.shape}")
    
    # Remove duplicates based on product name
    df = df.drop_duplicates(subset=['Product'], keep='first')
    logger.info(f"After deduplication: {df.shape[0]} products")
    
    # Remove rows with empty product names
    df = df[df['Product'].notna() & (df['Product'].str.strip() != '')]
    logger.info(f"After removing empty products: {df.shape[0]} products")
    
    # Process each product
    cleaned_products = []
    categories_dict = {}
    brands_dict = {}
    
    for idx, row in df.iterrows():
        try:
            # Extract brand and clean product name
            brand, clean_name = extract_brand(row['Product'])
            
            # Parse concerns and skin types
            concerns = parse_concerns(row['Concern'])
            skin_types = parse_skin_types(row['Skin type'])
            
            # Determine category
            category = categorize_product(row['Skin type'], row['Concern'], row['Product'])
            
            # Clean URLs
            product_url = clean_url(row['product_url'])
            image_url = clean_url(row['product_pic'])
            
            # Generate slug
            slug = generate_slug(clean_name)
            
            # Generate short description
            short_desc = generate_short_description(clean_name, concerns, skin_types)
            
            # Build product record
            product = {
                'name': clean_name,
                'slug': slug,
                'short_description': short_desc,
                'description': short_desc,  # Will be enriched later
                'price': None,  # Not available in dataset
                'original_price': None,
                'category': category,
                'brand': brand,
                'image_url': image_url,
                'image_urls': [image_url] if image_url else [],
                'product_url': product_url,
                'skin_type': skin_types if skin_types else ['all'],
                'concerns': concerns,
                'ingredients': [],
                'key_ingredients': [],
                'rating': None,
                'review_count': 0,
                'stock': 100,
                'is_active': True,
                'is_featured': False,
                'metadata': {
                    'original_name': normalize_string(row['Product']),
                    'original_skin_type': normalize_string(row['Skin type']),
                    'original_concern': normalize_string(row['Concern']),
                    'source': 'kaggle_indian_skincare_dataset',
                }
            }
            
            cleaned_products.append(product)
            
            # Track categories and brands
            if category not in categories_dict:
                categories_dict[category] = {
                    'name': category.replace('-', ' ').title(),
                    'slug': category,
                    'description': f"Products for {category.replace('-', ' ')}",
                }
            
            if brand not in brands_dict and brand != 'Unknown':
                brands_dict[brand] = {
                    'name': brand,
                    'slug': generate_slug(brand),
                    'description': f"{brand} skincare products",
                    'country': 'India',
                }
                
        except Exception as e:
            logger.warning(f"Error processing row {idx}: {e}")
            continue
    
    logger.info(f"Cleaned {len(cleaned_products)} products successfully")
    logger.info(f"Found {len(categories_dict)} categories")
    logger.info(f"Found {len(brands_dict)} brands")
    
    return cleaned_products, categories_dict, brands_dict


def save_cleaned_data(products: List[Dict], categories: Dict, brands: Dict):
    """Save cleaned data to JSON files."""
    # Ensure output directory exists
    OUTPUT_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
    
    # Save products
    with open(OUTPUT_JSON_PATH, 'w', encoding='utf-8') as f:
        json.dump(products, f, indent=2, ensure_ascii=False)
    logger.info(f"Saved {len(products)} products to {OUTPUT_JSON_PATH}")
    
    # Save categories
    with open(CATEGORIES_JSON_PATH, 'w', encoding='utf-8') as f:
        json.dump(list(categories.values()), f, indent=2, ensure_ascii=False)
    logger.info(f"Saved {len(categories)} categories to {CATEGORIES_JSON_PATH}")
    
    # Save brands
    with open(BRANDS_JSON_PATH, 'w', encoding='utf-8') as f:
        json.dump(list(brands.values()), f, indent=2, ensure_ascii=False)
    logger.info(f"Saved {len(brands)} brands to {BRANDS_JSON_PATH}")


def main():
    """Main pipeline execution."""
    logger.info("=" * 60)
    logger.info("INDIAN SKINCARE DATASET CLEANING PIPELINE")
    logger.info("=" * 60)
    
    # Load raw data
    logger.info(f"Loading raw data from {RAW_CSV_PATH}")
    df = pd.read_csv(RAW_CSV_PATH)
    logger.info(f"Loaded {df.shape[0]} rows, {df.shape[1]} columns")
    logger.info(f"Columns: {df.columns.tolist()}")
    
    # Clean and transform
    products, categories, brands = clean_dataset(df)
    
    # Save cleaned data
    save_cleaned_data(products, categories, brands)
    
    # Print summary
    logger.info("=" * 60)
    logger.info("CLEANING SUMMARY")
    logger.info("=" * 60)
    logger.info(f"Products: {len(products)}")
    logger.info(f"Categories: {len(categories)}")
    logger.info(f"Brands: {len(brands)}")
    
    # Show category distribution
    cat_counts = {}
    for p in products:
        cat = p['category']
        cat_counts[cat] = cat_counts.get(cat, 0) + 1
    
    logger.info("\nCategory Distribution:")
    for cat, count in sorted(cat_counts.items(), key=lambda x: x[1], reverse=True):
        logger.info(f"  {cat}: {count}")
    
    logger.info("\nTop Brands:")
    brand_counts = {}
    for p in products:
        brand = p['brand']
        brand_counts[brand] = brand_counts.get(brand, 0) + 1
    
    for brand, count in sorted(brand_counts.items(), key=lambda x: x[1], reverse=True)[:10]:
        logger.info(f"  {brand}: {count}")
    
    logger.info("=" * 60)
    logger.info("Pipeline completed successfully!")
    logger.info("=" * 60)


if __name__ == "__main__":
    main()
