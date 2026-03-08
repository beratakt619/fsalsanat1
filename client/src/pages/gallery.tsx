import { useQuery, useMutation } from "@tanstack/react-query";
import { API_BASE_URL } from "@/lib/api";
import { Artwork } from "@shared/schema";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, Palette, X, Send } from "lucide-react";
import { useState, useMemo, useCallback, memo } from "react";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const ArtworkCard = memo(({ artwork, onSelect, hasMessage }: { artwork: Artwork; onSelect: (art: Artwork) => void; hasMessage: boolean }) => (
  <Card
    className="group overflow-hidden hover-elevate active-elevate-2 transition-all card-3d border-2 border-transparent hover:border-cyan-400/50 dark:hover:border-purple-400/50 bg-white/40 dark:bg-white/5 backdrop-blur-sm shadow-xl hover:shadow-2xl"
    data-testid={`card-artwork-${artwork.id}`}
  >
    <div className="relative aspect-[4/3] overflow-hidden">
      <img
        src={artwork.imageUrl}
        alt={artwork.title}
        loading="lazy"
        className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-300"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="absolute top-3 right-3 gradient-primary text-white px-4 py-2 rounded-lg font-bold shadow-lg group-hover:shadow-2xl">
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
        onClick={() => onSelect(artwork)}
        className="w-full gradient-primary text-white font-bold rounded-lg transition-all transform hover:scale-105 shadow-lg"
        data-testid={`button-view-${artwork.id}`}
      >
        {hasMessage ? "Devam Et" : "Mesaj Gönder"}
      </Button>
    </CardFooter>
  </Card>
));

export default function Gallery() {
  const { currentUser, firebaseUser } = useAuth();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [buyMessage, setBuyMessage] = useState("");

  const { data: artworks, isLoading } = useQuery<Artwork[]>({
    queryKey: ["/api/artworks"],
    staleTime: 15 * 60 * 1000, // 15 min
    gcTime: 60 * 60 * 1000, // 1 hour
    refetchOnWindowFocus: false,
  });

  const { data: orders } = useQuery({
    queryKey: ["/api/my-orders"],
    queryFn: async () => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const res = await fetch(`${API_BASE_URL}/api/my-orders`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!currentUser,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const hasMessageForArtwork = (artworkId: string) => {
    return orders?.some((o: any) => o.artworkId === artworkId);
  };

  const buyMutation = useMutation({
    mutationFn: async () => {
      if (!selectedArtwork) throw new Error("Eser seçilmedi");
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("POST", "/api/orders", {
        artworkId: selectedArtwork.id,
        message: buyMessage,
      }, token);
    },
    onSuccess: (newOrder) => {
      toast({
        title: "Başarılı",
        description: "Mesaj gönderildi! Mesajlarım bölümünden sohbeti takip edebilirsiniz.",
      });
      setBuyMessage("");
      setSelectedArtwork(null);

      // Update cache instantly with new order
      queryClient.setQueryData(["/api/my-orders"], (oldOrders: any[] = []) => [
        newOrder,
        ...oldOrders
      ]);
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message === "Already has order" ? "Bu esere zaten mesaj göndermişsiniz" : "Mesaj gönderilemedi",
        variant: "destructive",
      });
    },
  });

  const filteredArtworks = useMemo(() => {
    if (!artworks) return [];
    const searchLower = searchTerm.toLowerCase();
    return artworks.filter((artwork) =>
      artwork.title.toLowerCase().includes(searchLower) ||
      artwork.artistName.toLowerCase().includes(searchLower) ||
      artwork.description.toLowerCase().includes(searchLower)
    );
  }, [artworks, searchTerm]);

  return (
    <div className="min-h-screen py-12 px-4 bg-gradient-to-b from-transparent via-purple-100/30 dark:via-purple-900/20 to-transparent">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-12 relative">
          <div className="absolute -top-20 right-0 w-72 h-72 rounded-full bg-gradient-to-br from-cyan-400 to-blue-400 opacity-10 blur-3xl" />
          <div className="relative z-10">
            <h1 className="text-5xl md:text-6xl font-serif font-bold mb-4 gradient-text">
              Sanat Galerisi
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              Öğrencilerin en etkileyici eserlerini keşfedin
            </p>

            {/* Search */}
            <div className="relative max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
              <Input
                placeholder="Eser veya sanatçı ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 py-3 rounded-lg border-2 border-purple-300/50 dark:border-purple-400/30 focus:border-cyan-400/80 dark:focus:border-cyan-400 bg-white/50 dark:bg-white/5 backdrop-blur-sm transition-all"
                data-testid="input-search"
              />
            </div>
          </div>
        </div>

        {/* Gallery Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(12)].map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="aspect-[4/3] w-full" />
                <CardContent className="p-4">
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredArtworks && filteredArtworks.length > 0 ? (
          <>
            <div className="mb-6 text-sm text-muted-foreground">
              {filteredArtworks.length} eser bulundu
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredArtworks.map((artwork) => (
                <ArtworkCard
                  key={artwork.id}
                  artwork={artwork}
                  onSelect={setSelectedArtwork}
                  hasMessage={hasMessageForArtwork(artwork.id)}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-16">
            <Palette className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <p className="text-lg text-muted-foreground">
              {searchTerm ? "Arama sonucu bulunamadı" : "Henüz eser eklenmemiş"}
            </p>
          </div>
        )}

        {/* Detail Modal */}
        <Dialog open={!!selectedArtwork} onOpenChange={(open) => !open && setSelectedArtwork(null)}>
          <DialogContent className="max-w-4xl glassmorphic bg-white/90 dark:bg-black/80 backdrop-blur-xl border border-white/30 dark:border-white/10 flex flex-col h-[90vh] max-h-[90vh] overflow-hidden p-0">
            {selectedArtwork && (
              <>
                <ScrollArea className="flex-1 overflow-hidden">
                  <div className="p-6 space-y-6">
                    <DialogHeader>
                      <DialogTitle className="font-serif text-3xl gradient-text">
                        {selectedArtwork.title}
                      </DialogTitle>
                    </DialogHeader>

                    <div className="relative group">
                      {/* 3D Image Container */}
                      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-200/50 via-cyan-200/50 to-pink-200/50 dark:from-purple-900/30 dark:via-cyan-900/30 dark:to-pink-900/30 p-1">
                        <div className="relative overflow-hidden rounded-xl transform transition-transform duration-500 group-hover:scale-105" style={{ perspective: '1000px' }}>
                          <img
                            src={selectedArtwork.imageUrl}
                            alt={selectedArtwork.title}
                            className="w-full h-auto max-h-[500px] object-cover rounded-lg shadow-2xl transform transition-all duration-300 group-hover:brightness-110"
                          />
                          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/20 rounded-lg pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Sanatçı</h3>
                          <p className="text-lg font-serif">{selectedArtwork.artistName}</p>
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Fiyat</h3>
                          <p className="text-2xl font-bold gradient-text">₺{selectedArtwork.price.toLocaleString('tr-TR')}</p>
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Oluşturulma Tarihi</h3>
                          <p className="text-lg">{new Date(selectedArtwork.createdAt).toLocaleDateString('tr-TR')}</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">Açıklama</h3>
                          <p className="text-base leading-relaxed bg-white/50 dark:bg-white/5 p-4 rounded-lg border border-white/30 dark:border-white/10">
                            {selectedArtwork.description}
                          </p>
                        </div>
                      </div>
                    </div>

                    {selectedArtwork && (
                      <div className="space-y-4 border-t border-white/20 dark:border-white/10 pt-6">
                        <div>
                          <Label className="text-sm font-semibold">Sanatçıya Mesajınız</Label>
                          <Textarea
                            placeholder="Eser hakkında sorularınızı yazın..."
                            value={buyMessage}
                            onChange={(e) => setBuyMessage(e.target.value)}
                            className="mt-2 min-h-[100px]"
                          />
                        </div>
                        <div className="bg-cyan-500/10 border border-cyan-400/30 rounded-lg p-3">
                          <p className="text-sm text-cyan-700 dark:text-cyan-300">
                            💳 Ödeme Shopier üzerinden güvenli bir şekilde gerçekleştirilecektir.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>

                <div className="shrink-0 border-t border-white/20 dark:border-white/10 p-6 bg-white/50 dark:bg-white/5">
                  {selectedArtwork && !hasMessageForArtwork(selectedArtwork.id) ? (
                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        className="flex-1 border-2"
                        onClick={() => setSelectedArtwork(null)}
                      >
                        Kapat
                      </Button>
                      {currentUser ? (
                        <Button
                          onClick={() => buyMutation.mutate()}
                          disabled={!buyMessage.trim() || buyMutation.isPending}
                          className="flex-1 gradient-primary text-white font-bold"
                        >
                          <Send className="h-4 w-4 mr-2" />
                          {buyMutation.isPending ? "Gönderiliyor..." : "Mesaj Gönder"}
                        </Button>
                      ) : (
                        <Button disabled className="flex-1">
                          Giriş Yapın
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        className="flex-1 border-2"
                        onClick={() => setSelectedArtwork(null)}
                      >
                        Kapat
                      </Button>
                      <Button disabled className="flex-1 gradient-primary text-white font-bold">
                        ✓ Mesaj Gönderildi
                      </Button>
                    </div>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
