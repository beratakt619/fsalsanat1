import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Artwork } from "@shared/schema";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Palette } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { useState } from "react";

interface Stats {
  totalArtworks: number;
  totalArtists: number;
}

export default function Home() {
  const { theme } = useTheme();
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const { data: artworks, isLoading } = useQuery<Artwork[]>({
    queryKey: ["/api/artworks"],
    staleTime: 10 * 60 * 1000, // 10 min
    gcTime: 30 * 60 * 1000, // 30 min
    refetchOnWindowFocus: false,
  });
  const { data: stats } = useQuery<Stats>({
    queryKey: ["/api/stats"],
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  return (
    <div className="min-h-screen">
      {/* Hero Section - Theme-aware Premium Background Images */}
      <section 
        className="relative px-4 overflow-hidden min-h-screen flex items-center justify-center"
        style={{
          backgroundImage: theme === 'dark'
            ? 'linear-gradient(135deg, rgba(0,0,0,0.35) 0%, rgba(15,0,21,0.4) 50%, rgba(0,0,0,0.35) 100%), url("https://i.ibb.co/SDkdQbFX/arkaplandark.png")'
            : 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(248,245,255,0.2) 50%, rgba(255,255,255,0.15) 100%), url("https://i.ibb.co/jv7GGRkB/arkaplanlight.png")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
          backgroundRepeat: 'no-repeat',
        }}
      >
        {/* Animated Glow Elements - Dark Theme */}
        {theme === 'dark' && (
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-gradient-to-b from-pink-500/30 to-transparent blur-3xl opacity-50 animate-pulse" />
            <div className="absolute top-1/4 right-0 w-80 h-80 bg-gradient-to-l from-cyan-500/30 to-transparent blur-3xl opacity-40 animate-float" />
            <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-gradient-to-t from-magenta-500/25 to-transparent blur-3xl opacity-35 animate-float" style={{ animationDelay: '2s' }} />
          </div>
        )}
        
        {/* Animated Glow Elements - Light Theme */}
        {theme === 'light' && (
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-gradient-to-b from-pink-400/25 to-transparent blur-3xl opacity-40 animate-pulse" />
            <div className="absolute top-1/4 right-0 w-80 h-80 bg-gradient-to-l from-cyan-400/25 to-transparent blur-3xl opacity-35 animate-float" />
            <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-gradient-to-t from-magenta-400/20 to-transparent blur-3xl opacity-30 animate-float" style={{ animationDelay: '2s' }} />
          </div>
        )}
        
        <div className="max-w-5xl mx-auto text-center relative z-10">
          <div className="space-y-6 md:space-y-10">
            <h1 
              className="text-6xl md:text-8xl font-bold font-serif mb-4 md:mb-8 leading-tight gradient-text-light"
            >
              FSAL Sanat Galerisi
            </h1>
            <p 
              className="text-lg md:text-2xl mb-8 md:mb-12 leading-relaxed font-light drop-shadow-lg"
              style={{
                color: theme === 'dark' ? '#a8e6f5' : '#7c3aed'
              }}
            >
              Öğrencilerin eserlerini keşfedin, koleksiyonunuza katın
            </p>
            <div className="flex gap-4 md:gap-6 justify-center flex-wrap items-center">
              <Link href="/gallery" data-testid="link-explore-gallery">
                <Button 
                  size="lg" 
                  className="px-8 md:px-12 py-3 md:py-5 rounded-full font-bold text-base md:text-lg text-white shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-110 hover:-translate-y-2" 
                  style={{
                    background: theme === 'dark'
                      ? 'linear-gradient(135deg, #ff1493 0%, #da70d6 100%)'
                      : 'linear-gradient(135deg, #ec4899 0%, #a855f7 100%)',
                    boxShadow: theme === 'dark'
                      ? '0 0 40px rgba(255, 20, 147, 0.6), 0 0 20px rgba(218, 112, 214, 0.4)'
                      : '0 0 30px rgba(236, 72, 153, 0.5), 0 0 15px rgba(168, 85, 247, 0.3)',
                  }}
                >
                  <Palette className="mr-3 h-5 md:h-6 w-5 md:w-6" />
                  Galeriyi Keşfet
                </Button>
              </Link>
              <Link href="/about" data-testid="link-about">
                <Button 
                  size="lg" 
                  className="px-8 md:px-12 py-3 md:py-5 rounded-full font-bold text-base md:text-lg text-white shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-110 hover:-translate-y-2 border-2" 
                  style={{
                    background: theme === 'dark'
                      ? 'linear-gradient(135deg, #00d9ff 0%, #0099cc 100%)'
                      : 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
                    borderColor: theme === 'dark' ? '#00d9ff' : '#06b6d4',
                    boxShadow: theme === 'dark'
                      ? '0 0 40px rgba(0, 217, 255, 0.6), 0 0 20px rgba(0, 153, 204, 0.4)'
                      : '0 0 30px rgba(6, 182, 212, 0.5), 0 0 15px rgba(8, 145, 178, 0.3)',
                  }}
                >
                  Hakkımızda
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Artworks Section */}
      <section 
        className={`py-20 px-4 ${
          theme === 'dark'
            ? 'bg-gradient-to-b from-black via-black to-black'
            : 'bg-gradient-to-b from-purple-50/80 via-pink-50/60 to-cyan-50/80'
        }`}
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 
              className="text-4xl md:text-5xl font-serif font-bold mb-4 gradient-text-heading-light"
            >
              Öne Çıkan Eserler
            </h2>
            <p 
              className="text-lg"
              style={{
                color: theme === 'dark' ? '#a1a1a1' : '#6b7280'
              }}
            >
              Sanatçılarımızın etkileyici çalışmaları
            </p>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="aspect-[4/3] w-full" />
                  <CardContent className="p-4">
                    <Skeleton className="h-6 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-1/2" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : artworks && artworks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {artworks.slice(0, 8).map((artwork) => (
                <Card
                  key={artwork.id}
                  className={`group overflow-hidden hover-elevate active-elevate-2 transition-all card-3d border-2 border-transparent hover:border-pink-400/50 dark:hover:border-cyan-400/50 backdrop-blur-sm ${
                    theme === 'dark'
                      ? 'bg-slate-800/80 hover:bg-slate-700/90'
                      : 'bg-white/80 hover:bg-purple-50/90'
                  }`}
                  data-testid={`card-artwork-${artwork.id}`}
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <img
                      src={artwork.imageUrl}
                      alt={artwork.title}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute top-2 right-2 bg-primary text-primary-foreground px-3 py-1 rounded-lg font-semibold shadow-lg">
                      ₺{artwork.price.toLocaleString()}
                    </div>
                  </div>
                  <CardHeader className="p-4">
                    <h3 className="font-serif text-xl font-semibold line-clamp-1">
                      {artwork.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {artwork.artistName}
                    </p>
                  </CardHeader>
                  <CardContent className="px-4 pb-2">
                    <p className="text-sm line-clamp-2 text-muted-foreground">
                      {artwork.description}
                    </p>
                  </CardContent>
                  <CardFooter className="p-4 pt-2">
                    <Button 
                      onClick={() => setSelectedArtwork(artwork)}
                      variant="outline" 
                      className="w-full" 
                      data-testid={`button-view-${artwork.id}`}
                    >
                      Detayları Gör
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Palette className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
              <p className="text-lg text-muted-foreground">
                Henüz eser eklenmemiş
              </p>
            </div>
          )}

          {artworks && artworks.length > 8 && (
            <div className="text-center mt-12">
              <Link href="/gallery">
                <Button size="lg" variant="outline" data-testid="button-view-all">
                  Tüm Eserleri Gör
                </Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Detail Modal */}
      <Dialog open={!!selectedArtwork} onOpenChange={(open) => !open && setSelectedArtwork(null)}>
        <DialogContent className="max-w-2xl glassmorphic bg-white/90 dark:bg-black/80 backdrop-blur-xl border border-white/30 dark:border-white/10">
          {selectedArtwork && (
            <ScrollArea className="max-h-[80vh]">
              <div className="p-6 space-y-4">
                <DialogHeader>
                  <DialogTitle className="font-serif text-2xl gradient-text">
                    {selectedArtwork.title}
                  </DialogTitle>
                </DialogHeader>

                <div className="relative group">
                  <div className="relative overflow-hidden rounded-xl">
                    <img
                      src={selectedArtwork.imageUrl}
                      alt={selectedArtwork.title}
                      className="w-full h-auto max-h-[400px] object-cover rounded-lg shadow-2xl"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase">Sanatçı</h3>
                    <p className="text-lg">{selectedArtwork.artistName}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase">Fiyat</h3>
                    <p className="text-2xl font-bold gradient-text">₺{selectedArtwork.price.toLocaleString('tr-TR')}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase mb-2">Açıklama</h3>
                    <p className="text-base leading-relaxed bg-white/50 dark:bg-white/5 p-4 rounded-lg border border-white/30 dark:border-white/10">
                      {selectedArtwork.description}
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button 
                    variant="outline" 
                    className="flex-1 border-2"
                    onClick={() => setSelectedArtwork(null)}
                  >
                    Kapat
                  </Button>
                  <Link href="/gallery">
                    <Button className="flex-1 gradient-primary text-white font-bold">
                      Galeriyi Gör
                    </Button>
                  </Link>
                </div>
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>

      {/* Stats Section - Vibrant */}
      <section className="py-20 px-4 bg-gradient-to-r from-pink-100 via-magenta-100 to-cyan-100 dark:from-pink-900/20 dark:via-magenta-900/20 dark:to-cyan-900/20">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card 
              data-testid="card-stat-artworks"
              className="gradient-primary text-white shadow-2xl hover:shadow-3xl transform transition-all hover:scale-105 hover:-translate-y-2 card-3d"
            >
              <CardContent className="p-8 text-center">
                <div className="text-5xl md:text-6xl font-serif font-bold mb-2" data-testid="text-artwork-count">
                  {stats?.totalArtworks || 0}
                </div>
                <div className="text-lg opacity-90">Sanat Eseri</div>
              </CardContent>
            </Card>
            <Card 
              data-testid="card-stat-artists"
              className="gradient-accent text-white shadow-2xl hover:shadow-3xl transform transition-all hover:scale-105 hover:-translate-y-2 card-3d"
            >
              <CardContent className="p-8 text-center">
                <div className="text-5xl md:text-6xl font-serif font-bold mb-2" data-testid="text-artist-count">
                  {stats?.totalArtists || 0}
                </div>
                <div className="text-lg opacity-90">Sanatçı</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
