"use client"

import { useState, useEffect } from "react"
import { Loader2, AlertTriangle } from "lucide-react"

interface AnalysisImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string
  fallbackClassName?: string
}

/**
 * A smart image component that handles:
 * 1. Standard URLs/Base64
 * 2. Private Supabase Storage paths (by fetching a signed URL)
 */
export function AnalysisImage({ src, fallbackClassName, className, ...props }: AnalysisImageProps) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    async function resolve() {
      if (!src || src === 'failed_to_upload') {
        setLoading(false)
        return
      }

      // If it's already a full URL or Base64, use it directly
      if (src.startsWith('http') || src.startsWith('data:')) {
        setResolvedUrl(src)
        setLoading(false)
        return
      }

      // Otherwise, treat it as a storage path and fetch a signed URL
      try {
        setLoading(true)
        const res = await fetch(`/api/storage/url?path=${encodeURIComponent(src)}`)
        if (res.ok) {
          const data = await res.json()
          setResolvedUrl(data.url)
        } else {
          console.error('Failed to resolve image path:', src)
          setError(true)
        }
      } catch (err) {
        console.error('Error resolving image:', err)
        setError(true)
      } finally {
        setLoading(false)
      }
    }

    resolve()
  }, [src])

  if (loading) {
    return (
      <div className={`flex items-center justify-center bg-white/5 animate-pulse ${className} ${fallbackClassName}`}>
        <Loader2 className="w-5 h-5 text-terracotta animate-spin" />
      </div>
    )
  }

  if (error || !resolvedUrl) {
    return (
      <div className={`flex flex-col items-center justify-center bg-white/5 text-zinc-600 ${className} ${fallbackClassName}`}>
        <AlertTriangle className="w-6 h-6 mb-1" />
        <span className="text-[10px]">Image Unavailable</span>
      </div>
    )
  }

  return (
    <img 
      src={resolvedUrl} 
      className={className} 
      {...props} 
      onError={() => setError(true)}
    />
  )
}
