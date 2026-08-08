"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { GlassCard } from "@/components/glass/GlassCard"
import { DupeCard } from "@/components/products/DupeCard"
import { Loader2, Search } from "lucide-react"

export default function DupePage() {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<Array<{
    original: { name: string; brand: string; price: number; currency: string; concerns: string[] }
    dupe: { name: string; brand: string; price: number; currency: string; concerns: string[]; is_indian_brand: boolean }
  }>>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSearch = async () => {
    if (!query.trim()) return
    setLoading(true)
    setError(null)

    try {
      const res = await fetch("/api/dupe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_name: query }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Search failed")
      }

      const data = await res.json()
      setResults(data.dupes || [])
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-3xl text-white">Dupe Engine</h1>
        <p className="text-zinc-400 mt-1">Find affordable Indian alternatives to expensive skincare products</p>
      </div>

      <GlassCard className="p-5 mb-6">
        <div className="flex gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Search for a product (e.g., Estee Lauder Advanced Night Repair)"
            className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-indian-gold/50 focus:ring-1 focus:ring-indian-gold/50"
          />
          <button
            onClick={handleSearch}
            disabled={loading || !query.trim()}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-indian-gold to-indian-gold-dark text-charcoal font-semibold disabled:opacity-50 hover:opacity-90 transition-opacity flex items-center gap-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            Find Dupe
          </button>
        </div>

        {error && (
          <p className="mt-3 text-sm text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">{error}</p>
        )}
      </GlassCard>

      {results.length > 0 && (
        <div className="space-y-6">
          {results.map((result, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <DupeCard original={result.original} dupe={result.dupe} />
            </motion.div>
          ))}
        </div>
      )}

      {results.length === 0 && !loading && (
        <GlassCard className="p-8 text-center">
          <p className="text-zinc-500">
            Search for an expensive product to find Indian alternatives
          </p>
        </GlassCard>
      )}
    </div>
  )
}
