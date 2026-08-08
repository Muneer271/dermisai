'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'

interface FitzpatrickType {
  id: string
  label: string
  name: string
  hex: string
  description: string
}

const FITZPATRICK_TYPES: FitzpatrickType[] = [
  {
    id: 'Type I',
    label: 'Type I',
    name: 'Very Fair',
    hex: '#F6D5B8',
    description: 'rarely burns, very light'
  },
  {
    id: 'Type II',
    label: 'Type II',
    name: 'Fair',
    hex: '#E8B89A',
    description: 'Kashmiri / North Indian'
  },
  {
    id: 'Type III',
    label: 'Type III',
    name: 'Wheatish',
    hex: '#D4956A',
    description: 'most common North India'
  },
  {
    id: 'Type IV',
    label: 'Type IV',
    name: 'Wheatish Brown',
    hex: '#BB7347',
    description: 'common across India'
  },
  {
    id: 'Type V',
    label: 'Type V',
    name: 'Brown',
    hex: '#8D5524',
    description: 'common South India'
  },
  {
    id: 'Type VI',
    label: 'Type VI',
    name: 'Deep Brown',
    hex: '#4A2912',
    description: 'Dravidian skin tone'
  }
]

interface FitzpatrickSelectorProps {
  userId: string
  initialSelection?: string
  onSelectionChange?: (type: string) => void
  showDescription?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function FitzpatrickSelector({
  userId,
  initialSelection,
  onSelectionChange,
  showDescription = true,
  size = 'md'
}: FitzpatrickSelectorProps) {
  const [selectedType, setSelectedType] = useState<string | null>(initialSelection || null)
  const [loading, setLoading] = useState(false)

  const handleSelect = async (type: string) => {
    if (selectedType === type) return
    
    setLoading(true)
    setSelectedType(type)
    
    // Simulate save - in production, this would call Supabase
    setTimeout(() => {
      setLoading(false)
      onSelectionChange?.(type)
    }, 500)
  }

  const getSwatchSize = () => {
    switch (size) {
      case 'sm': return '40px'
      case 'lg': return '64px'
      default: return '56px'
    }
  }

  const swatchSize = getSwatchSize()

  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
          {FITZPATRICK_TYPES.map((item) => (
            <motion.div
              key={item.id}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <motion.button
                type="button"
                onClick={() => handleSelect(item.id)}
                style={{
                  width: swatchSize,
                  height: swatchSize,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'transparent',
                  border: selectedType === item.id 
                    ? '3px solid #C4622D' 
                    : '1px solid rgba(255,255,255,0.2)',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
                  transition: 'all 0.2s'
                }}
                whileTap={{ scale: 0.95 }}
                animate={{
                  scale: selectedType === item.id ? 1.1 : 1
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              >
                <div 
                  style={{ 
                    width: '100%', 
                    height: '100%', 
                    borderRadius: '50%',
                    backgroundColor: item.hex 
                  }} 
                />
              </motion.button>
              <span style={{ 
                fontSize: '10px', 
                fontWeight: 500, 
                color: '#9CA3AF', 
                marginTop: '8px',
                letterSpacing: '0.05em'
              }}>
                {item.label}
              </span>
            </motion.div>
          ))}
        </div>
        
        {selectedType && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ textAlign: 'center' }}
          >
            <p style={{ 
              fontSize: '18px', 
              fontWeight: 600, 
              color: '#F5ECD7' 
            }}>
              {FITZPATRICK_TYPES.find(t => t.id === selectedType)?.name}
            </p>
            {showDescription && (
              <p style={{ 
                fontSize: '14px', 
                color: '#9CA3AF', 
                marginTop: '4px' 
              }}>
                {FITZPATRICK_TYPES.find(t => t.id === selectedType)?.description}
              </p>
            )}
          </motion.div>
        )}
        
        <p style={{ 
          fontSize: '12px', 
          color: '#6B7280', 
          textAlign: 'center',
          marginTop: '8px'
        }}>
          This helps us recommend products for your exact skin tone
        </p>
      </div>
    </div>
  )
}