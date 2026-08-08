import { GlassCard } from "@/components/glass/GlassCard"
import { motion } from "framer-motion"
import { ExternalLink, Search } from "lucide-react"
import { cn } from "@/lib/utils/cn"

interface Product {
  id: number
  name: string
  brand: string | null
  price: number | null
  currency: string
  concerns: string[] | null
  image_url: string | null
  rating: number | null
  is_indian_brand: boolean
  is_budget_alternative: boolean
}

interface ProductCardProps {
  product: Product
  onFindDupe?: (productId: number) => void
  className?: string
}

export function ProductCard({ product, onFindDupe, className }: ProductCardProps) {
  return (
    <GlassCard className={cn("p-4 flex flex-col gap-3", className)}>
      <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-charcoal-mid">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-charcoal-light text-4xl font-display">
            {product.name?.charAt(0) || "P"}
          </div>
        )}
        {product.is_indian_brand && (
          <span className="absolute top-2 left-2 px-2 py-0.5 text-xs font-semibold rounded-full bg-terracotta text-white">
            Indian
          </span>
        )}
        {product.is_budget_alternative && (
          <span className="absolute top-2 right-2 px-2 py-0.5 text-xs font-semibold rounded-full bg-indian-gold text-charcoal">
            Budget Pick
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-xs text-sky-blue-light uppercase tracking-wider font-medium">
          {product.brand || "Unknown Brand"}
        </p>
        <h3 className="font-display text-lg leading-tight text-white">
          {product.name}
        </h3>
        {product.rating && (
          <div className="flex items-center gap-1">
            <span className="text-indian-gold text-sm">★</span>
            <span className="text-xs text-zinc-400">{product.rating.toFixed(1)}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {product.concerns?.slice(0, 3).map((concern) => (
          <span
            key={concern}
            className="px-2 py-0.5 text-xs rounded-full bg-white/5 text-zinc-300 border border-white/10"
          >
            {concern}
          </span>
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between pt-2 border-t border-white/10">
        <span className="font-display text-xl text-indian-gold">
          ₹{product.price?.toLocaleString() || "—"}
        </span>
        <div className="flex gap-2">
          {onFindDupe && (
            <button
              onClick={() => onFindDupe(product.id)}
              className="flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg bg-terracotta/20 text-terracotta-light hover:bg-terracotta/30 transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              Find Dupe
            </button>
          )}
          <button className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-zinc-400 hover:text-white">
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>
      </div>
    </GlassCard>
  )
}
