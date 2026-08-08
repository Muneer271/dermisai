"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils/cn"
import {
  LayoutDashboard,
  ScanFace,
  Scan,
  CalendarDays,
  Camera,
  Repeat,
  Route,
  MessageCircle,
  ShoppingBag,
  User,
  LogOut,
} from "lucide-react"

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/analyze/skin", label: "Analyze Skin", icon: ScanFace },
  { href: "/analyze/hair", label: "Analyze Hair", icon: Scan },
  { href: "/routine", label: "Routine", icon: CalendarDays },
  { href: "/scanner", label: "Scanner", icon: Camera },
  { href: "/dupe", label: "Dupe Engine", icon: Repeat },
  { href: "/journey", label: "Skin Journey", icon: Route },
  { href: "/chat", label: "AI Chat", icon: MessageCircle },
  { href: "/shop", label: "Shop", icon: ShoppingBag },
]

export function Sidebar() {
  const pathname = usePathname()

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = "/login"
  }

  return (
    <aside className="w-64 flex-shrink-0 border-r border-white/10 bg-charcoal/50 backdrop-blur-xl flex flex-col">
      <div className="p-6 border-b border-white/10">
        <h1 className="font-display text-2xl text-gradient-skin">DERMAS</h1>
        <p className="text-xs text-zinc-500 mt-1">AI Skin & Hair OS</p>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all",
                isActive
                  ? "bg-terracotta/20 text-terracotta-light"
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              )}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <Link
          href="/profile"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all mb-1",
            pathname === "/profile"
              ? "bg-terracotta/20 text-terracotta-light"
              : "text-zinc-400 hover:text-white hover:bg-white/5"
          )}
        >
          <User className="w-4 h-4" />
          Profile
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-all w-full"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </aside>
  )
}
