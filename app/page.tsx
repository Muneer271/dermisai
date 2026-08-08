import Link from 'next/link'
import '@/app/horizon-hero.css'
import HeroSectionClient from '@/components/ui/HeroSectionClient'

export default function LandingPage() {
  return (
    <main style={{ background: '#1A1A2E' }}>
      <HeroSectionClient />

      <section style={{
        background: '#1A1A2E',
        padding: '120px 5vw',
        position: 'relative',
        zIndex: 20
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

          <p style={{
            fontFamily: 'DM Sans, sans-serif',
            fontSize: '10px',
            fontWeight: 500,
            letterSpacing: '0.12em',
            color: '#C4622D',
            textTransform: 'uppercase',
            marginBottom: '24px'
          }}>
            What DERMAS does
          </p>

          <h2 style={{
            fontFamily: 'Cormorant Garamond, Georgia, serif',
            fontSize: 'clamp(32px, 5vw, 64px)',
            fontWeight: 300,
            color: '#F5ECD7',
            lineHeight: 1.2,
            marginBottom: '80px',
            maxWidth: '700px'
          }}>
            Six features that change how India does skincare.
          </h2>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1px',
            border: '1px solid rgba(139,115,85,0.2)',
          }}>
            {[
              { 
                num: '01', 
                title: 'AI Skin Analysis', 
                desc: 'Upload a selfie. NVIDIA vision AI returns a clinical breakdown of your condition, severity, and skin type in under 8 seconds.' 
              },
              { 
                num: '02', 
                title: 'SkinSwap Dupe Engine', 
                desc: 'Scan any expensive product and instantly find Indian alternatives at one fifth the price.' 
              },
              { 
                num: '03', 
                title: 'Personalized Routine', 
                desc: 'AM and PM routine generated from your exact scan results and real-time climate data for your city.' 
              },
              { 
                num: '04', 
                title: 'Ingredient Scanner', 
                desc: 'Photograph any product label. Get an instant Safe, Caution, or Avoid verdict based on your skin profile.' 
              },
              { 
                num: '05', 
                title: 'Skin Journey', 
                desc: 'Upload weekly photos. AI tracks your progress and shows measurable improvements over time.' 
              },
              { 
                num: '06', 
                title: 'DERMA AI Chat', 
                desc: 'A personal skincare advisor that knows your exact scan results and history. Not generic advice. Yours.' 
              },
            ].map((item) => (
              <div 
                key={item.num} 
                style={{
                  padding: '40px 32px',
                  background: 'rgba(245,236,215,0.02)',
                  borderBottom: '1px solid rgba(139,115,85,0.15)',
                }}
              >
                <div style={{
                  fontFamily: 'DM Sans, sans-serif',
                  fontSize: '10px',
                  fontWeight: 500,
                  letterSpacing: '0.12em',
                  color: '#C4622D',
                  marginBottom: '16px'
                }}>
                  {item.num}
                </div>
                <div style={{
                  fontFamily: 'Cormorant Garamond, Georgia, serif',
                  fontSize: '22px',
                  fontWeight: 400,
                  color: '#F5ECD7',
                  marginBottom: '12px',
                  lineHeight: 1.2
                }}>
                  {item.title}
                </div>
                <div style={{
                  fontFamily: 'DM Sans, sans-serif',
                  fontSize: '13px',
                  color: 'rgba(245,236,215,0.5)',
                  lineHeight: 1.7
                }}>
                  {item.desc}
                </div>
              </div>
            ))}
          </div>

          <div style={{
            marginTop: '80px',
            display: 'flex',
            gap: '16px',
            flexWrap: 'wrap'
          }}>
            <Link href="/signup" style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '14px 32px',
              background: '#C4622D',
              color: '#F5ECD7',
              fontFamily: 'DM Sans, sans-serif',
              fontSize: '13px',
              fontWeight: 500,
              letterSpacing: '0.04em',
              textDecoration: 'none',
              borderRadius: '6px',
              transition: 'all 0.3s ease'
            }}>
              Start Free Analysis →
            </Link>
            <Link href="/login" style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '14px 32px',
              border: '0.5px solid rgba(139,115,85,0.4)',
              color: 'rgba(245,236,215,0.6)',
              fontFamily: 'DM Sans, sans-serif',
              fontSize: '13px',
              fontWeight: 400,
              textDecoration: 'none',
              borderRadius: '6px',
              transition: 'all 0.3s ease'
            }}>
              Sign In
            </Link>
          </div>

        </div>
      </section>
    </main>
  )
}