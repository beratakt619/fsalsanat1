import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./theme-toggle";
import { useAuth } from "@/lib/auth-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Palette, LogOut, LayoutDashboard, Menu, X, MessageSquare } from "lucide-react";
import { useState } from "react";
import { Logo } from "./logo";
import { FSALBranding } from "./fsal-branding";

export function Navbar() {
  const [location] = useLocation();
  const { currentUser, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Ana Sayfa" },
    { href: "/gallery", label: "Galeri" },
    { href: "/about", label: "Hakkımızda" },
    { href: "/support", label: "Destek" },
  ];

  const getRoleBadge = () => {
    if (!currentUser) return null;
    const config = {
      admin: { variant: "destructive" as const, label: "Admin" },
      artist: { variant: "default" as const, label: "Sanatçı" },
      user: { variant: "secondary" as const, label: "Kullanıcı" },
    };
    const role = config[currentUser.role];
    return <Badge variant={role.variant}>{role.label}</Badge>;
  };

  const getDashboardLink = () => {
    if (!currentUser) return null;
    if (currentUser.role === "admin") return "/admin";
    if (currentUser.role === "artist") return "/artist";
    return null;
  };

  return (
    <nav className="sticky top-0 z-50 glassmorphic bg-gradient-to-r from-white/80 via-pink-50/80 to-cyan-50/80 dark:from-black/90 dark:via-black/85 dark:to-black/90 border-b border-pink-200/50 dark:border-white/10 shadow-lg">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href="/" data-testid="link-home">
            <button className="flex items-center gap-2 hover-elevate active-elevate-2 px-2 py-1 rounded-lg transition-all transform hover:scale-105">
              <FSALBranding />
            </button>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-2">
            {navLinks.map((link) => (
              <Link 
                key={link.href} 
                href={link.href}
                data-testid={`link-nav-${link.label.toLowerCase().replace(/\s+/g, '-').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')}`}
              >
                <Button variant={location === link.href ? "secondary" : "ghost"}>
                  {link.label}
                </Button>
              </Link>
            ))}
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            
            {currentUser ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2" data-testid="button-user-menu">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback>{currentUser.email[0].toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:inline">{currentUser.email.split('@')[0]}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col gap-1">
                      <div className="text-sm font-medium">{currentUser.email}</div>
                      {getRoleBadge()}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {getDashboardLink() && (
                    <>
                      <Link href={getDashboardLink()!}>
                        <DropdownMenuItem data-testid="link-dashboard">
                          <LayoutDashboard className="mr-2 h-4 w-4" />
                          Panel
                        </DropdownMenuItem>
                      </Link>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  {currentUser?.role === "user" && (
                    <>
                      <Link href="/messages">
                        <DropdownMenuItem data-testid="link-messages">
                          <MessageSquare className="mr-2 h-4 w-4" />
                          Mesajlarım
                        </DropdownMenuItem>
                      </Link>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  <DropdownMenuItem onClick={signOut} data-testid="button-logout">
                    <LogOut className="mr-2 h-4 w-4" />
                    Çıkış Yap
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" data-testid="link-login">
                    Giriş Yap
                  </Button>
                </Link>
                <Link href="/register">
                  <Button data-testid="link-register">
                    Kayıt Ol
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 space-y-2 border-t">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <Button
                  variant={location === link.href ? "secondary" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </Button>
              </Link>
            ))}
            {!currentUser && (
              <>
                <Link href="/login">
                  <Button
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Giriş Yap
                  </Button>
                </Link>
                <Link href="/register">
                  <Button
                    className="w-full justify-start"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Kayıt Ol
                  </Button>
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
