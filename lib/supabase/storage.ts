import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

/**
 * Uploads a base64 encoded image to Supabase Storage
 * @param base64 The base64 string (with or without data prefix)
 * @param path The path including filename (e.g., 'analyses/xyz.jpg')
 * @returns The storage path or null if failed
 */
export async function uploadBase64Image(base64: string, path: string) {
  if (!supabase) {
    throw new Error('Supabase client is not initialized. Check environment variables.')
  }

  try {
    // Remove data prefix if present
    const base64Data = base64.replace(/^data:image\/\w+;base64,/, '')
    
    // Convert base64 to buffer
    const buffer = Buffer.from(base64Data, 'base64')
    
    const { data, error } = await supabase.storage
      .from('analyses')
      .upload(path, buffer, {
        contentType: 'image/jpeg',
        upsert: true
      })

    if (error) {
      console.error('Storage upload error:', error.message)
      throw new Error(`Storage upload failed: ${error.message}`)
    }

    return data.path
  } catch (err) {
    console.error('Failed to upload image:', err)
    throw err
  }
}

/**
 * Gets a signed URL for a storage path
 * Used for private buckets
 */
export async function getImageUrl(path: string) {
  if (!path) return null
  
  // If it's already a URL (e.g. legacy data), return as is
  if (path.startsWith('http') || path.startsWith('data:')) return path

  try {
    const { data, error } = await supabase.storage
      .from('analyses')
      .createSignedUrl(path, 3600) // 1 hour expiry

    if (error) {
      console.error('Signed URL error:', error.message)
      return null
    }

    return data.signedUrl
  } catch (err) {
    console.error('Failed to get signed URL:', err)
    return null
  }
}
