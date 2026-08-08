# Product Catalog Ingestion Pipeline

Complete pipeline for downloading, cleaning, enriching, and uploading the Indian Skincare Dataset to Supabase.

## 📁 Project Structure

```
scripts/pipeline/
├── schema.sql                 # Supabase database schema
├── clean_data.py             # Data cleaning and transformation
├── upload_to_supabase.py     # Batch upload with error handling
├── enrich_products.py        # AI enrichment for descriptions/tags
├── validate_data.py          # Data validation and testing
└── README.md                 # This file
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
pip install pandas supabase python-dotenv openai kagglehub
```

### 2. Set Environment Variables

Create a `.env` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NVIDIA_API_KEY=your_nvidia_api_key
```

### 3. Run the Pipeline

```bash
# Step 1: Create database schema (run in Supabase SQL Editor)
# Copy contents of schema.sql and execute in Supabase dashboard

# Step 2: Clean and transform data
python scripts/pipeline/clean_data.py

# Step 3: (Optional) AI enrichment
python scripts/pipeline/enrich_products.py

# Step 4: Upload to Supabase
python scripts/pipeline/upload_to_supabase.py

# Step 5: Validate data
python scripts/pipeline/validate_data.py
```

## 📊 Dataset Information

- **Source**: Kaggle - Indian Skincare Dataset (arushin4/indian-skincare-dataset)
- **Original Size**: 214 products
- **Columns**: Skin type, Product, Concern, product_url, product_pic
- **License**: Public dataset

## 🗄️ Database Schema

### Tables Created:
- `categories` - Product categories with hierarchy support
- `brands` - Brand information
- `products` - Main product catalog with full-text search
- `tags` - Product tags
- `product_tags` - Many-to-many relationship
- `reviews` - User reviews and ratings

### Key Features:
- UUID primary keys
- Foreign key relationships
- Full-text search with GIN index
- Row Level Security (RLS)
- Automatic updated_at triggers
- Product count tracking

## 🔧 Pipeline Steps

### 1. Data Cleaning (`clean_data.py`)
- Removes duplicates and empty entries
- Extracts brand names from product titles
- Categorizes products based on keywords
- Parses concerns and skin types into arrays
- Generates SEO-friendly slugs
- Cleans and validates URLs
- Creates short descriptions from available data

### 2. AI Enrichment (`enrich_products.py`)
- Generates detailed product descriptions
- Extracts key ingredients
- Creates searchable tags
- Uses NVIDIA NIM API (Kimi K2.5 model)
- Rate-limited with retry logic

### 3. Upload (`upload_to_supabase.py`)
- Batch uploads with configurable batch size
- Error handling with exponential backoff
- Foreign key mapping (categories, brands)
- Individual record fallback for failed batches
- Comprehensive logging

### 4. Validation (`validate_data.py`)
- Checks for missing required fields
- Validates data types and formats
- Detects duplicate slugs
- Verifies foreign key relationships
- Runs sample queries for usability testing

## 📝 Sample Frontend Queries

### Get all products with category and brand info:
```typescript
const { data } = await supabase
  .from('products')
  .select(`
    *,
    categories(name, slug),
    brands(name, slug)
  `)
  .eq('is_active', true)
  .order('created_at', { ascending: false });
```

### Search products by skin type:
```typescript
const { data } = await supabase
  .from('products')
  .select('*')
  .contains('skin_type', ['oily', 'combination']);
```

### Full-text search:
```typescript
const { data } = await supabase
  .from('products')
  .select('name, description, image_url')
  .textSearch('search_vector', 'moisturizer');
```

### Get products by category:
```typescript
const { data } = await supabase
  .from('products')
  .select('*')
  .eq('category_id', categoryId)
  .order('name');
```

## 🎯 Output Files

After running the pipeline:

```
data/cleaned/
├── products_cleaned.json      # Cleaned product data
├── products_enriched.json     # AI-enriched product data (optional)
├── categories.json            # Extracted categories
└── brands.json                # Extracted brands
```

## ⚙️ Configuration

### Batch Upload Settings:
- `BATCH_SIZE`: 50 records per batch
- `MAX_RETRIES`: 3 attempts per failed batch
- `RETRY_DELAY`: 2 seconds (exponential backoff)

### AI Enrichment Settings:
- `REQUEST_DELAY`: 1.5 seconds between API calls
- `MAX_RETRIES`: 3 attempts per product
- `MODEL`: moonshotai/kimi-k2.5

## 🔍 Troubleshooting

### Common Issues:

1. **Missing Environment Variables**: Ensure `.env` file exists with all required keys
2. **Supabase Connection**: Verify URL and service role key are correct
3. **API Rate Limits**: NVIDIA free tier has limits - adjust `REQUEST_DELAY` if needed
4. **Schema Errors**: Run `schema.sql` before uploading data
5. **Duplicate Slugs**: The pipeline handles duplicates via `on_conflict='slug'`

### Logs:
All scripts output detailed logs to console. Check for:
- `✓` Success indicators
- `✗` Error messages
- `WARNING` Non-critical issues

## 📈 Performance

- **Cleaning**: ~214 products in <5 seconds
- **Enrichment**: ~214 products in ~5-10 minutes (rate limited)
- **Upload**: ~214 products in ~10-30 seconds (batch upload)
- **Validation**: <5 seconds

## 🛡️ Best Practices

1. Always run validation after upload
2. Keep backups of cleaned JSON files
3. Monitor API usage for rate limits
4. Use service role key only for backend operations
5. Enable RLS policies for production
6. Regular data validation checks
