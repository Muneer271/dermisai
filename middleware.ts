import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )
  const { pathname } = request.nextUrl

  // Define strict public paths
  const publicPaths = ['/', '/login', '/signup']
  const isPublicPath = publicPaths.includes(pathname)

  // Allow essential public assets and specific public APIs if they exist
  const isPublicAsset = pathname.startsWith('/_next/') || pathname.includes('.')
  
  if (isPublicPath || isPublicAsset) {
    return supabaseResponse
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Redirect unauthenticated users to login
  if (!user) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('redirectedFrom', pathname)
    return NextResponse.redirect(url)
  }

  // Redirect authenticated users away from auth pages
  if (pathname === '/login' || pathname === '/signup') {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  // Redirect legacy /analyze/* paths to /dashboard/analyze/*
  if (pathname.startsWith('/analyze/')) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard' + pathname
    return NextResponse.redirect(url)
  }

  // Redirect legacy /shop, /scanner, /chat, /routine, /journey, /dupe, /profile to /dashboard/*
  const legacyPaths = ['/shop', '/scanner', '/chat', '/routine', '/journey', '/dupe', '/profile']
  if (legacyPaths.includes(pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard' + pathname
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
