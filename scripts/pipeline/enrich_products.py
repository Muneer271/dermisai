"""
AI enrichment script for product descriptions and tags.
Uses NVIDIA NIM API to generate enhanced product content.
"""

import os
import json
import time
import logging
from pathlib import Path
from typing import Dict, List, Any
from dotenv import load_dotenv
from openai import OpenAI

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ─── Configuration ────────────────────────────────────────────
load_dotenv(Path(__file__).parent.parent.parent / ".env.local")

NVIDIA_API_KEY = os.getenv("NVIDIA_API_KEY")
if not NVIDIA_API_KEY:
    raise ValueError("Missing NVIDIA API key in environment variables")

# Initialize NVIDIA client
client = OpenAI(
    baseURL='https://integrate.api.nvidia.com/v1',
    api_key=NVIDIA_API_KEY
)

# File paths
CLEANED_PRODUCTS_PATH = Path("data/cleaned/products_cleaned.json")
ENRICHED_PRODUCTS_PATH = Path("data/cleaned/products_enriched.json")

# Rate limiting
REQUEST_DELAY = 1.5  # seconds between API calls
MAX_RETRIES = 3


def generate_enhanced_description(product: Dict) -> Dict[str, str]:
    """Generate enhanced product description using AI."""
    name = product.get('name', '')
    skin_type = ', '.join(product.get('skin_type', []))
    concerns = ', '.join(product.get('concerns', []))
    
    prompt = f"""Generate a compelling product description for this Indian skincare product:

Product: {name}
Skin Types: {skin_type}
Concerns: {concerns}

Return ONLY a JSON object with these fields:
{{
  "description": "A detailed 3-4 sentence product description highlighting benefits and key features",
  "short_description": "A concise 1-sentence description for quick viewing",
  "key_ingredients": ["list", "of", "key", "ingredients"],
  "tags": ["list", "of", "relevant", "tags", "for", "search"]
}}

Rules:
- Keep descriptions professional and informative
- Focus on benefits for Indian skin types
- Include relevant skincare terminology
- Tags should be lowercase, single words or short phrases
- Return ONLY valid JSON, no markdown or explanations"""

    for attempt in range(MAX_RETRIES):
        try:
            response = client.chat.completions.create(
                model='moonshotai/kimi-k2.5',
                messages=[
                    {'role': 'system', 'content': 'You are a skincare expert specializing in Indian beauty products. Return only valid JSON.'},
                    {'role': 'user', 'content': prompt}
                ],
                temperature=0.7,
                max_tokens=500
            )
            
            content = response.choices[0].message.content
            
            # Parse JSON response
            try:
                # Remove markdown if present
                if '```' in content:
                    content = content.split('```')[1]
                    if content.startswith('json'):
                        content = content[4:]
                
                result = json.loads(content.strip())
                return result
                
            except json.JSONDecodeError:
                logger.warning(f"Failed to parse AI response for '{name}'")
                return {
                    'description': product.get('description', ''),
                    'short_description': product.get('short_description', ''),
                    'key_ingredients': [],
                    'tags': []
                }
                
        except Exception as e:
            logger.warning(f"Attempt {attempt + 1} failed for '{name}': {e}")
            if attempt < MAX_RETRIES - 1:
                time.sleep(REQUEST_DELAY * (attempt + 1))
    
    # Return original data if all attempts fail
    return {
        'description': product.get('description', ''),
        'short_description': product.get('short_description', ''),
        'key_ingredients': [],
        'tags': []
    }


def enrich_products(products: List[Dict]) -> List[Dict]:
    """Enrich all products with AI-generated content."""
    logger.info(f"Starting AI enrichment for {len(products)} products")
    
    enriched_products = []
    success_count = 0
    error_count = 0
    
    for i, product in enumerate(products):
        logger.info(f"Enriching product {i+1}/{len(products)}: {product.get('name', 'unknown')}")
        
        try:
            enhancement = generate_enhanced_description(product)
            
            # Merge AI data with original product
            enriched_product = {
                **product,
                'description': enhancement.get('description', product.get('description', '')),
                'short_description': enhancement.get('short_description', product.get('short_description', '')),
                'key_ingredients': enhancement.get('key_ingredients', []),
                'tags': enhancement.get('tags', []),
                'metadata': {
                    **product.get('metadata', {}),
                    'ai_enriched': True,
                    'enriched_at': time.strftime('%Y-%m-%d %H:%M:%S')
                }
            }
            
            enriched_products.append(enriched_product)
            success_count += 1
            
            # Rate limiting
            time.sleep(REQUEST_DELAY)
            
        except Exception as e:
            logger.error(f"Failed to enrich product '{product.get('name', 'unknown')}': {e}")
            enriched_products.append(product)  # Keep original
            error_count += 1
    
    logger.info(f"Enrichment complete: {success_count} succeeded, {error_count} failed")
    return enriched_products


def main():
    """Main enrichment pipeline."""
    logger.info("=" * 60)
    logger.info("AI PRODUCT ENRICHMENT PIPELINE")
    logger.info("=" * 60)
    
    # Load cleaned products
    logger.info(f"Loading products from {CLEANED_PRODUCTS_PATH}")
    with open(CLEANED_PRODUCTS_PATH, 'r', encoding='utf-8') as f:
        products = json.load(f)
    
    logger.info(f"Loaded {len(products)} products")
    
    # Enrich products
    enriched_products = enrich_products(products)
    
    # Save enriched products
    logger.info(f"Saving enriched products to {ENRICHED_PRODUCTS_PATH}")
    with open(ENRICHED_PRODUCTS_PATH, 'w', encoding='utf-8') as f:
        json.dump(enriched_products, f, indent=2, ensure_ascii=False)
    
    logger.info("=" * 60)
    logger.info("Enrichment pipeline completed!")
    logger.info("=" * 60)


if __name__ == "__main__":
    main()
