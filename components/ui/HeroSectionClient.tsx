'use client'

import dynamic from 'next/dynamic'

const HeroSection = dynamic(
  () => import('@/components/ui/horizon-hero-section').then(mod => {
    return { default: mod.Component }
  }),
  { 
    ssr: false,
    loading: () => (
      <div style={{
        height: '100vh',
        background: '#1A1A2E',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#F5ECD7',
        fontFamily: 'DM Sans, sans-serif',
        fontSize: '14px',
        letterSpacing: '0.1em'
      }}>
        Loading DERMAS...
      </div>
    )
  }
)

export default function HeroSectionClient() {
  return <HeroSection />
}