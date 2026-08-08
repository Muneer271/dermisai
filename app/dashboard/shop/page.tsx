"use client"

import { useState, useEffect, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { createClient } from "@/lib/supabase/client"
import { GlassCard } from "@/components/glass/GlassCard"
import {
  Loader2,
  Search,
  SlidersHorizontal,
  X,
  ExternalLink,
  Star,
  Droplets,
  Shield,
  Sparkles,
  ChevronDown,
  Grid3X3,
  List,
  ArrowUpRight,
} from "lucide-react"

interface Product {
  id: string
  name: string
  slug: string
  description: string | null
  short_description: string | null
  price: number | null
  original_price: number | null
  currency: string
  image_url: string | null
  image_urls: string[] | null
  product_url: string | null
  skin_type: string[] | null
  concerns: string[] | null
  ingredients: string[] | null
  key_ingredients: string[] | null
  rating: number | null
  review_count: number
  stock: number
  is_active: boolean
  is_featured: boolean
  category_id: string | null
  brand_id: string | null
  metadata: Record<string, unknown> | null
  categories?: { name: string; slug: string } | null
  brands?: { name: string; slug: string } | null
}

interface Category {
  id: string
  name: string
  slug: string
  product_count: number
}

interface Brand {
  id: string
  name: string
  slug: string
}

type ViewMode = "grid" | "list"

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null)
  const [selectedSkinType, setSelectedSkinType] = useState<string | null>(null)
  const [selectedConcern, setSelectedConcern] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>("grid")
  const [showFilters, setShowFilters] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [sortBy, setSortBy] = useState<"name" | "rating" | "newest">("newest")
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  const PAGE_SIZE = 24

  useEffect(() => {
    loadInitialData()
  }, [])

  useEffect(() => {
    setPage(1)
    fetchProducts()
  }, [selectedCategory, selectedBrand, selectedSkinType, selectedConcern, sortBy])

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1)
      fetchProducts()
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const loadInitialData = async () => {
    const supabase = createClient()

    const [{ data: catsData }, { data: brandsData }] = await Promise.all([
      supabase.from("categories").select("id, name, slug, product_count").order("name"),
      supabase.from("brands").select("id, name, slug").order("name"),
    ])

    setCategories(catsData || [])
    setBrands(brandsData || [])
    fetchProducts()
  }

  const fetchProducts = async (append = false) => {
    if (!append) setLoading(true)
    const supabase = createClient()

    let query = supabase
      .from("products")
      .select(
        `
        *,
        categories (name, slug),
        brands (name, slug)
      `,
        { count: "exact" }
      )
      .eq("is_active", true)

    // Apply filters
    if (selectedCategory) {
      query = query.eq("category_id", selectedCategory)
    }
    if (selectedBrand) {
      query = query.eq("brand_id", selectedBrand)
    }
    if (selectedSkinType) {
      query = query.contains("skin_type", [selectedSkinType])
    }
    if (selectedConcern) {
      query = query.contains("concerns", [selectedConcern])
    }

    // Search
    if (searchQuery.trim()) {
      query = query.textSearch("search_vector", searchQuery.trim(), { type: "websearch" })
    }

    // Sort
    switch (sortBy) {
      case "name":
        query = query.order("name")
        break
      case "rating":
        query = query.order("rating", { ascending: false, nullsFirst: false })
        break
      case "newest":
      default:
        query = query.order("created_at", { ascending: false })
        break
    }

    // Pagination
    const currentPage = append ? page : 1
    const from = (currentPage - 1) * PAGE_SIZE
    const to = from + PAGE_SIZE - 1
    query = query.range(from, to)

    const { data, count, error } = await query

    if (error) {
      console.error("Error fetching products:", error)
    } else {
      if (append) {
        setProducts((prev) => [...prev, ...(data || [])])
      } else {
        setProducts(data || [])
      }
      setHasMore((count || 0) > to + 1)
    }

    setLoading(false)
  }

  const loadMore = () => {
    setPage((prev) => prev + 1)
    fetchProducts(true)
  }

  const clearFilters = useCallback(() => {
    setSelectedCategory(null)
    setSelectedBrand(null)
    setSelectedSkinType(null)
    setSelectedConcern(null)
    setSearchQuery("")
  }, [])

  const activeFilterCount = [selectedCategory, selectedBrand, selectedSkinType, selectedConcern].filter(Boolean).length

  const skinTypes = ["oily", "dry", "combination", "normal", "sensitive"]
  const concerns = Array.from(
    new Set(
      products
        .flatMap((p) => p.concerns || [])
        .filter(Boolean)
        .sort()
    )
  ).slice(0, 12)

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display text-3xl text-white">Shop</h1>
        <p className="text-zinc-400 mt-1">Discover skincare products curated for Indian skin</p>
      </div>

      {/* Search & Controls Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products, brands, ingredients..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-sky-blue/50 text-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
            showFilters || activeFilterCount > 0
              ? "bg-sky-blue/20 border-sky-blue/30 text-sky-blue-light"
              : "bg-white/5 border-white/10 text-zinc-400 hover:text-white hover:bg-white/10"
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-sky-blue/30 text-[10px] font-bold">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* View Toggle */}
        <div className="flex rounded-xl border border-white/10 overflow-hidden">
          <button
            onClick={() => setViewMode("grid")}
            className={`p-2.5 transition-colors ${
              viewMode === "grid" ? "bg-white/10 text-white" : "bg-white/5 text-zinc-500 hover:text-white"
            }`}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`p-2.5 transition-colors ${
              viewMode === "list" ? "bg-white/10 text-white" : "bg-white/5 text-zinc-500 hover:text-white"
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>

        {/* Sort */}
        <div className="relative">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "name" | "rating" | "newest")}
            className="appearance-none w-full sm:w-auto px-4 py-2.5 pr-8 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-sky-blue/50 cursor-pointer"
          >
            <option value="newest" className="bg-charcoal-mid">Newest</option>
            <option value="name" className="bg-charcoal-mid">Name A-Z</option>
            <option value="rating" className="bg-charcoal-mid">Top Rated</option>
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
        </div>
      </div>

      {/* Filter Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mb-6"
          >
            <GlassCard className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg text-white">Filters</h3>
                {activeFilterCount > 0 && (
                  <button
                    onClick={clearFilters}
                    className="text-xs text-zinc-400 hover:text-terracotta flex items-center gap-1"
                  >
                    <X className="w-3 h-3" />
                    Clear all
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Category Filter */}
                <div>
                  <label className="text-xs text-zinc-500 uppercase tracking-wider mb-2 block">Category</label>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                        className={`px-2.5 py-1 rounded-full text-xs transition-all ${
                          selectedCategory === cat.id
                            ? "bg-terracotta text-white"
                            : "bg-white/5 border border-white/10 text-zinc-400 hover:border-white/30"
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Brand Filter */}
                <div>
                  <label className="text-xs text-zinc-500 uppercase tracking-wider mb-2 block">Brand</label>
                  <select
                    value={selectedBrand || ""}
                    onChange={(e) => setSelectedBrand(e.target.value || null)}
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-sky-blue/50 appearance-none cursor-pointer"
                  >
                    <option value="" className="bg-charcoal-mid">All Brands</option>
                    {brands.map((brand) => (
                      <option key={brand.id} value={brand.id} className="bg-charcoal-mid">
                        {brand.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Skin Type Filter */}
                <div>
                  <label className="text-xs text-zinc-500 uppercase tracking-wider mb-2 block">Skin Type</label>
                  <div className="flex flex-wrap gap-1.5">
                    {skinTypes.map((type) => (
                      <button
                        key={type}
                        onClick={() => setSelectedSkinType(selectedSkinType === type ? null : type)}
                        className={`px-2.5 py-1 rounded-full text-xs capitalize transition-all ${
                          selectedSkinType === type
                            ? "bg-sky-blue text-white"
                            : "bg-white/5 border border-white/10 text-zinc-400 hover:border-white/30"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Concern Filter */}
                <div>
                  <label className="text-xs text-zinc-500 uppercase tracking-wider mb-2 block">Concern</label>
                  <select
                    value={selectedConcern || ""}
                    onChange={(e) => setSelectedConcern(e.target.value || null)}
                    className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-sky-blue/50 appearance-none cursor-pointer"
                  >
                    <option value="" className="bg-charcoal-mid">All Concerns</option>
                    {concerns.map((concern) => (
                      <option key={concern} value={concern} className="bg-charcoal-mid">
                        {concern}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results Count */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-zinc-500">
          {loading ? "Searching..." : `${products.length} products found`}
        </p>
      </div>

      {/* Products Grid/List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-terracotta animate-spin" />
        </div>
      ) : products.length > 0 ? (
        <div
          className={
            viewMode === "grid"
              ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
              : "flex flex-col gap-3"
          }
        >
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              viewMode={viewMode}
              onClick={() => setSelectedProduct(product)}
            />
          ))}
        </div>
      ) : (
        <GlassCard className="p-12 text-center">
          <Search className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
          <h3 className="font-display text-xl text-white mb-2">No products found</h3>
          <p className="text-zinc-500 text-sm mb-4">
            Try adjusting your search or filters
          </p>
          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              className="px-4 py-2 rounded-lg bg-terracotta/20 text-terracotta-light hover:bg-terracotta/30 transition-colors text-sm"
            >
              Clear all filters
            </button>
          )}
        </GlassCard>
      )}

      {/* Load More Button */}
      {hasMore && !loading && products.length > 0 && (
        <div className="flex justify-center mt-8">
          <button
            onClick={loadMore}
            className="px-6 py-3 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-medium hover:bg-white/15 transition-colors"
          >
            Load More Products
          </button>
        </div>
      )}

      {/* Product Detail Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <ProductDetailModal
            product={selectedProduct}
            onClose={() => setSelectedProduct(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/* ─── Product Card Component ─────────────────────────────────── */

function ProductCard({
  product,
  viewMode,
  onClick,
}: {
  product: Product
  viewMode: ViewMode
  onClick: () => void
}) {
  const brandName = product.brands?.name || "Unknown"
  const categoryName = product.categories?.name

  if (viewMode === "list") {
    return (
      <motion.div
        layout
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        whileHover={{ y: -2 }}
        onClick={onClick}
        className="flex gap-4 p-4 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 cursor-pointer transition-all group"
      >
        <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-white/5">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none"
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-600">
              <Droplets className="w-6 h-6" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-zinc-500">{brandName}</p>
              <h3 className="text-sm font-medium text-white truncate">{product.name}</h3>
            </div>
            <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-terracotta transition-colors flex-shrink-0" />
          </div>
          {categoryName && (
            <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] bg-white/10 text-zinc-400">
              {categoryName}
            </span>
          )}
          {product.concerns && product.concerns.length > 0 && (
            <div className="flex gap-1 mt-1.5 flex-wrap">
              {product.concerns.slice(0, 3).map((c) => (
                <span key={c} className="text-[10px] text-zinc-500">
                  {c}
                </span>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="group rounded-xl bg-white/5 border border-white/10 hover:border-white/20 overflow-hidden cursor-pointer transition-all"
    >
      {/* Image */}
      <div className="aspect-square overflow-hidden bg-white/5 relative">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              ;(e.target as HTMLImageElement).style.display = "none"
              ;(e.target as HTMLImageElement).parentElement?.classList.add("flex", "items-center", "justify-center")
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-zinc-600">
            <Droplets className="w-8 h-8" />
          </div>
        )}
        {product.is_featured && (
          <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-indian-gold/90 text-[10px] font-bold text-black flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            Featured
          </div>
        )}
        {product.rating && (
          <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/60 text-[10px] text-white flex items-center gap-1">
            <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
            {product.rating.toFixed(1)}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <p className="text-[10px] text-zinc-500 uppercase tracking-wider">{brandName}</p>
        <h3 className="text-sm font-medium text-white mt-0.5 line-clamp-2 leading-tight">
          {product.name}
        </h3>
        {categoryName && (
          <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] bg-white/10 text-zinc-400">
            {categoryName}
          </span>
        )}
        {product.skin_type && product.skin_type.length > 0 && (
          <div className="flex gap-1 mt-2 flex-wrap">
            {product.skin_type.slice(0, 2).map((s) => (
              <span
                key={s}
                className="text-[9px] px-1.5 py-0.5 rounded-full bg-sky-blue/10 text-sky-blue-light capitalize"
              >
                {s}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}

/* ─── Product Detail Modal ───────────────────────────────────── */

function ProductDetailModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const brandName = product.brands?.name || "Unknown"
  const categoryName = product.categories?.name

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#1a1a2e] border border-white/10 shadow-2xl"
      >
        {/* Close Button */}
        <div className="sticky top-0 z-10 flex justify-end p-4 bg-gradient-to-b from-[#1a1a2e] to-transparent">
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <div className="px-6 pb-6 -mt-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Image */}
            <div className="aspect-square rounded-xl overflow-hidden bg-white/5">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    ;(e.target as HTMLImageElement).style.display = "none"
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-zinc-600">
                  <Droplets className="w-12 h-12" />
                </div>
              )}
            </div>

            {/* Details */}
            <div className="space-y-4">
              <div>
                <p className="text-sm text-zinc-500">{brandName}</p>
                <h2 className="font-display text-xl text-white mt-1">{product.name}</h2>
              </div>

              {categoryName && (
                <span className="inline-block px-3 py-1 rounded-full text-xs bg-white/10 text-zinc-300">
                  {categoryName}
                </span>
              )}

              {/* Rating */}
              {product.rating && (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < Math.round(product.rating || 0)
                            ? "text-yellow-400 fill-yellow-400"
                            : "text-zinc-600"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-zinc-400">
                    {product.rating.toFixed(1)} ({product.review_count} reviews)
                  </span>
                </div>
              )}

              {/* Description */}
              {(product.description || product.short_description) && (
                <div>
                  <h3 className="text-sm font-medium text-white mb-1">About</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    {product.description || product.short_description}
                  </p>
                </div>
              )}

              {/* Skin Type */}
              {product.skin_type && product.skin_type.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-white mb-2 flex items-center gap-1.5">
                    <Droplets className="w-4 h-4 text-sky-blue" />
                    Skin Type
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {product.skin_type.map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-1 rounded-full text-xs bg-sky-blue/10 text-sky-blue-light capitalize border border-sky-blue/20"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Concerns */}
              {product.concerns && product.concerns.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-white mb-2 flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-terracotta" />
                    Targets
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {product.concerns.map((c) => (
                      <span
                        key={c}
                        className="px-2.5 py-1 rounded-full text-xs bg-terracotta/10 text-terracotta-light border border-terracotta/20 capitalize"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Ingredients */}
              {product.key_ingredients && product.key_ingredients.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-white mb-2 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indian-gold" />
                    Key Ingredients
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {product.key_ingredients.map((ing) => (
                      <span
                        key={ing}
                        className="px-2.5 py-1 rounded-full text-xs bg-indian-gold/10 text-indian-gold border border-indian-gold/20"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Stock */}
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-xs font-medium ${
                    product.stock > 0
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      : "bg-red-500/10 text-red-400 border border-red-500/20"
                  }`}
                >
                  {product.stock > 0 ? `In Stock (${product.stock})` : "Out of Stock"}
                </span>
              </div>

              {/* External Link */}
              {product.product_url && (
                <a
                  href={product.product_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-terracotta text-white font-medium hover:bg-terracotta/90 transition-colors text-sm"
                >
                  View Product
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
