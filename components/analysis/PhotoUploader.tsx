"use client"

import { useState, useCallback, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Upload, X, Loader2 } from "lucide-react"
import { GlassCard } from "@/components/glass/GlassCard"

interface PhotoUploaderProps {
  onUpload: (base64: string) => void
  label?: string
}

// Lightweight Canvas-based compression — no external dependency
async function compressImage(
  file: File,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.75
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement("canvas")
      let { width, height } = img
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height)
        width = Math.round(width * ratio)
        height = Math.round(height * ratio)
      }
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext("2d")
      if (!ctx) { reject(new Error("Canvas unavailable")); return }
      ctx.drawImage(img, 0, 0, width, height)
      resolve(canvas.toDataURL("image/jpeg", quality).split(",")[1])
    }
    img.onerror = () => reject(new Error("Failed to load image"))
    img.src = URL.createObjectURL(file)
  })
}

export function PhotoUploader({
  onUpload,
  label = "Upload a photo",
}: PhotoUploaderProps) {
  const [preview, setPreview] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) return
    setIsProcessing(true)
    try {
      const base64 = await compressImage(file, 800, 800, 0.75)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview(reader.result as string)
        onUpload(base64)
        setIsProcessing(false)
      }
      reader.readAsDataURL(file)
    } catch {
      setIsProcessing(false)
    }
  }, [onUpload])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }, [handleFile])

  const clearPreview = useCallback(() => {
    setPreview(null)
    if (inputRef.current) inputRef.current.value = ""
  }, [])

  return (
    <GlassCard hover={false} className="p-6">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        className="hidden"
      />

      <AnimatePresence mode="wait">
        {preview ? (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="relative"
          >
            <img
              src={preview}
              alt="Uploaded"
              className="w-full h-64 object-cover rounded-xl"
            />
            <button
              onClick={clearPreview}
              className="absolute top-3 right-3 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="upload"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`
                relative border-2 border-dashed rounded-xl p-12 text-center cursor-pointer
                transition-all duration-200
                ${isDragging
                  ? "border-terracotta bg-terracotta/10"
                  : "border-white/20 hover:border-white/40 hover:bg-white/5"
                }
              `}
            >
              {isProcessing ? (
                <div className="flex flex-col items-center gap-4">
                  <Loader2 className="w-12 h-12 text-terracotta animate-spin" />
                  <p className="text-white/70">Compressing image...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4">
                  <div className="p-4 rounded-full bg-white/5">
                    <Upload className="w-8 h-8 text-terracotta" />
                  </div>
                  <div>
                    <p className="text-white font-medium">{label}</p>
                    <p className="text-white/50 text-sm mt-1">
                      Drag & drop or click to browse
                    </p>
                  </div>
                  <p className="text-white/30 text-xs">
                    Auto-compressed to 800px JPEG
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  )
}
