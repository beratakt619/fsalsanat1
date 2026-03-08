import { useState, useEffect, useRef } from "react";
import { API_BASE_URL } from "@/lib/api";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Artwork, InsertArtwork, Order } from "@shared/schema";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Palette, Plus, Trash2, Shield, Settings, ShoppingCart, MessageSquare } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";
import { Logo } from "@/components/logo";

export default function ArtistPanel() {
  const { currentUser, firebaseUser } = useAuth();
  const { toast } = useToast();
  const [isAddingArtwork, setIsAddingArtwork] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [shopierProductId, setShopierProductId] = useState("");
  const [shopierApiKey, setShopierApiKey] = useState(currentUser?.shopierApiKey || "");
  const [shopierApiSecret, setShopierApiSecret] = useState(currentUser?.shopierApiSecret || "");
  const [replyMessage, setReplyMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      const viewport = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]') as HTMLElement;
      if (viewport) {
        // Try multiple methods to ensure scroll works
        viewport.scrollTop = viewport.scrollHeight;

        // Use requestAnimationFrame to ensure DOM has updated
        requestAnimationFrame(() => {
          viewport.scrollTop = viewport.scrollHeight;

          // Also try a second frame for extra safety
          requestAnimationFrame(() => {
            viewport.scrollTop = viewport.scrollHeight;
          });
        });
      }
    }
  };

  // Force scroll to bottom after state update
  const forceScrollToBottom = () => {
    setTimeout(() => {
      scrollToBottom();
    }, 100); // Increased timeout for reliability
  };

  const { data: artworks, isLoading } = useQuery<Artwork[]>({
    queryKey: ["/api/artworks/my"],
    queryFn: async () => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const res = await fetch(`${API_BASE_URL}/api/artworks/my`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
    enabled: currentUser?.role === "artist",
    staleTime: 3 * 60 * 1000, // 3 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const { data: orders, isLoading: ordersLoading } = useQuery<Order[]>({
    queryKey: ["/api/artist/orders"],
    queryFn: async () => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const res = await fetch(`${API_BASE_URL}/api/artist/orders`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
    enabled: currentUser?.role === "artist",
    staleTime: 3 * 60 * 1000, // 3 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const addArtworkMutation = useMutation({
    mutationFn: async (data: InsertArtwork) => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("POST", "/api/artworks", data, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/artworks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artworks/my"] });
      toast({
        title: "Eser eklendi",
        description: "Eseriniz başarıyla yayınlandı",
      });
      setIsAddingArtwork(false);
      resetForm();
    },
    onError: () => {
      toast({
        title: "Hata",
        description: "Eser eklenemedi",
        variant: "destructive",
      });
    },
  });

  const deleteArtworkMutation = useMutation({
    mutationFn: async (artworkId: string) => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("DELETE", `/api/artworks/${artworkId}`, {}, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/artworks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artworks/my"] });
      toast({
        title: "Eser silindi",
      });
    },
    onError: () => {
      toast({
        title: "Hata",
        description: "Eser silinemedi",
        variant: "destructive",
      });
    },
  });

  const saveShopierMutation = useMutation({
    mutationFn: async () => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("POST", "/api/artist/shopier/save-credentials", {
        apiKey: shopierApiKey,
        apiSecret: shopierApiSecret,
      }, token);
    },
    onSuccess: () => {
      toast({
        title: "Başarılı",
        description: "Shopier kimlik bilgileri kaydedildi",
      });
      setIsSettingsOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
    onError: () => {
      toast({
        title: "Hata",
        description: "Kimlik bilgileri kaydedilemedi",
        variant: "destructive",
      });
    },
  });

  const replyMutation = useMutation({
    mutationFn: async (msg: string) => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("POST", `/api/orders/${selectedOrder!.id}/reply`, { message: msg }, token);
    },
    onSuccess: async () => {
      toast({ title: "Mesaj gönderildi ✓" });
      // Hemen sunucudan yeni veri çek
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const res = await fetch(`${API_BASE_URL}/api/artist/orders`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const newOrders = await res.json();
        queryClient.setQueryData(["/api/artist/orders"], newOrders);
        const updatedOrder = newOrders.find((o: Order) => o.id === selectedOrder?.id);
        if (updatedOrder) {
          setSelectedOrder(updatedOrder);
          // Chat'i en aşağıya kaydır
          setTimeout(() => scrollToBottom(), 100);
        }
      }
    },
    onError: (error: any) => {
      const errorMsg = error?.response?.data?.message || error?.message || "Mesaj gönderilemedi";
      toast({ title: "Hata", description: errorMsg, variant: "destructive" });
    },
  });

  // Auto-scroll to bottom whenever order is selected (dialog opens)
  useEffect(() => {
    if (selectedOrder) {
      scrollToBottom();
      setTimeout(() => scrollToBottom(), 80);
    }
  }, [selectedOrder]);


  const closeOrderMutation = useMutation({
    mutationFn: async () => {
      if (!selectedOrder) throw new Error("Sipariş seçilmedi");
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("POST", `/api/orders/${selectedOrder.id}/close`, {}, token);
    },
    onSuccess: () => {
      toast({ title: "Sohbet kapatıldı" });
      queryClient.invalidateQueries({ queryKey: ["/api/artist/orders"] });
      setSelectedOrder(null);
    },
  });

  const deleteOrderMutation = useMutation({
    mutationFn: async () => {
      if (!selectedOrder) throw new Error("Sipariş seçilmedi");
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("DELETE", `/api/orders/${selectedOrder.id}`, {}, token);
    },
    onSuccess: () => {
      toast({ title: "Sohbet silindi" });
      queryClient.invalidateQueries({ queryKey: ["/api/artist/orders"] });
      setSelectedOrder(null);
    },
  });

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setPrice("");
    setImageFile(null);
    setImagePreview("");
    setShopierProductId("");
  };

  const handleAddArtwork = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum < 0) {
      toast({
        title: "Hata",
        description: "Geçerli bir fiyat girin",
        variant: "destructive",
      });
      return;
    }
    if (!imageFile) {
      toast({
        title: "Hata",
        description: "Lütfen bir görsel seçin",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", imageFile);
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;

      const uploadRes = await fetch(`${API_BASE_URL}/api/artworks/upload`, {
        method: "POST",
        body: formData,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!uploadRes.ok) {
        throw new Error("Dosya yüklenemedi");
      }

      const { imageUrl } = await uploadRes.json();

      addArtworkMutation.mutate({
        title,
        description,
        price: priceNum,
        imageUrl,
        shopierProductId: shopierProductId || undefined,
      });
    } catch (error) {
      toast({
        title: "Hata",
        description: "Görsel yüklenemedi",
        variant: "destructive",
      });
      setIsUploading(false);
    }
  };

  if (currentUser?.role !== "artist" && currentUser?.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-400 via-cyan-300 to-pink-400 dark:from-purple-900 dark:via-cyan-900 dark:to-pink-900 opacity-20" />
        <Card className="max-w-md glassmorphic bg-white/80 dark:bg-black/60 backdrop-blur-xl border border-white/30 dark:border-white/10 shadow-2xl relative z-10">
          <CardContent className="p-8 text-center">
            <Shield className="mx-auto h-16 w-16 text-purple-500 dark:text-cyan-400 mb-4" />
            <p className="text-lg font-semibold">Bu sayfaya erişim yetkiniz yok</p>
            <p className="text-sm text-muted-foreground mt-2">
              Sadece sanatçı rolüne sahip kullanıcılar eser ekleyebilir
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4 bg-gradient-to-b from-transparent via-purple-100/20 dark:via-purple-900/15 to-transparent">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-5xl font-serif font-bold mb-2 gradient-text">Sanatçı Paneli</h1>
            <p className="text-muted-foreground text-lg">Eserlerinizi yönetin</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="lg" className="border-purple-300/50 dark:border-purple-400/30">
                  <Settings className="mr-2 h-5 w-5" />
                  Shopier Ayarları
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md glassmorphic bg-white/90 dark:bg-black/70 backdrop-blur-xl border border-white/30 dark:border-white/10">
                <DialogHeader className="bg-gradient-to-r from-purple-100/50 via-cyan-100/50 to-pink-100/50 dark:from-purple-900/30 dark:via-cyan-900/30 dark:to-pink-900/30 -m-6 mb-4 p-6">
                  <DialogTitle className="font-serif text-2xl gradient-text">Shopier API Ayarları</DialogTitle>
                  <DialogDescription>
                    Shopier API kimlik bilgilerinizi girin
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="apiKey">API Key</Label>
                    <Input
                      id="apiKey"
                      type="password"
                      value={shopierApiKey}
                      onChange={(e) => setShopierApiKey(e.target.value)}
                      placeholder="API Key girin"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="apiSecret">API Secret</Label>
                    <Input
                      id="apiSecret"
                      type="password"
                      value={shopierApiSecret}
                      onChange={(e) => setShopierApiSecret(e.target.value)}
                      placeholder="API Secret girin"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsSettingsOpen(false)}
                  >
                    İptal
                  </Button>
                  <Button
                    type="submit"
                    disabled={saveShopierMutation.isPending}
                    onClick={() => saveShopierMutation.mutate()}
                  >
                    {saveShopierMutation.isPending ? "Kaydediliyor..." : "Kaydet"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Dialog open={isAddingArtwork} onOpenChange={setIsAddingArtwork}>
              <DialogTrigger asChild>
                <Button size="lg" className="gradient-primary text-white font-bold" data-testid="button-add-artwork">
                  <Plus className="mr-2 h-5 w-5" />
                  Yeni Eser Ekle
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl glassmorphic bg-white/90 dark:bg-black/70 backdrop-blur-xl border border-white/30 dark:border-white/10 flex flex-col max-h-[90vh]">
                <form onSubmit={handleAddArtwork} className="flex flex-col overflow-y-auto">
                  <DialogHeader className="bg-gradient-to-r from-purple-100/50 via-cyan-100/50 to-pink-100/50 dark:from-purple-900/30 dark:via-cyan-900/30 dark:to-pink-900/30 -m-6 mb-4 p-6 flex-shrink-0">
                    <DialogTitle className="font-serif text-3xl gradient-text">Yeni Eser Ekle</DialogTitle>
                    <DialogDescription>
                      Eserinizin detaylarını girin ve galeride yayınlayın
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-6 px-6 overflow-y-auto flex-1">
                    <div className="space-y-2">
                      <Label htmlFor="title">Başlık *</Label>
                      <Input
                        id="title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                        data-testid="input-title"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Açıklama *</Label>
                      <Textarea
                        id="description"
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        required
                        data-testid="textarea-description"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="price">Fiyat (₺) *</Label>
                        <Input
                          id="price"
                          type="number"
                          min="0"
                          step="0.01"
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          required
                          data-testid="input-price"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="shopierProductId">Shopier Ürün ID (Opsiyonel)</Label>
                        <Input
                          id="shopierProductId"
                          value={shopierProductId}
                          onChange={(e) => setShopierProductId(e.target.value)}
                          placeholder="Shopier entegrasyonu için"
                          data-testid="input-shopier-id"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="imageFile">Görsel Dosyası *</Label>
                      <Input
                        id="imageFile"
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        required
                        data-testid="input-image-file"
                        className="cursor-pointer"
                      />
                      <p className="text-xs text-muted-foreground">JPG, PNG veya GIF formatında. Mobil cihazlardan da yükleyebilirsiniz.</p>
                    </div>
                    {imagePreview && (
                      <div className="space-y-2">
                        <Label>Görsel Önizleme</Label>
                        <div className="aspect-[4/3] rounded-lg overflow-hidden bg-muted">
                          <img
                            src={imagePreview}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  <DialogFooter className="border-t mt-6 pt-4 px-6 pb-6 flex-shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsAddingArtwork(false)}
                      data-testid="button-cancel"
                    >
                      İptal
                    </Button>
                    <Button type="submit" disabled={addArtworkMutation.isPending || isUploading} data-testid="button-submit-artwork">
                      {isUploading ? "Yükleniyor..." : addArtworkMutation.isPending ? "Ekleniyor..." : "Eseri Yayınla"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Tabs defaultValue="artworks" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="artworks" className="gap-2">
              <Palette className="h-4 w-4" />
              <span>Eserlerim</span>
            </TabsTrigger>
            <TabsTrigger value="orders" className="gap-2">
              <ShoppingCart className="h-4 w-4" />
              <span>Siparişler</span>
            </TabsTrigger>
          </TabsList>

          {/* Artworks Tab */}
          <TabsContent value="artworks" className="space-y-4">
            <h2 className="text-2xl font-serif font-semibold mb-6">Eserlerim</h2>
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {[...Array(4)].map((_, i) => (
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
                {artworks.map((artwork) => (
                  <Card
                    key={artwork.id}
                    className="group overflow-hidden"
                    data-testid={`card-artwork-${artwork.id}`}
                  >
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <img
                        src={artwork.imageUrl}
                        alt={artwork.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 right-2 bg-primary text-primary-foreground px-3 py-1 rounded-lg font-semibold shadow-lg">
                        ₺{artwork.price.toLocaleString()}
                      </div>
                    </div>
                    <CardHeader className="p-4">
                      <h3 className="font-serif text-xl font-semibold line-clamp-1">
                        {artwork.title}
                      </h3>
                    </CardHeader>
                    <CardContent className="px-4 pb-2">
                      <p className="text-sm line-clamp-2 text-muted-foreground">
                        {artwork.description}
                      </p>
                    </CardContent>
                    <CardFooter className="p-4 pt-2">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="destructive"
                            size="sm"
                            className="w-full"
                            data-testid={`button-delete-${artwork.id}`}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Sil
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Eseri Sil</AlertDialogTitle>
                            <AlertDialogDescription>
                              Bu eseri silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel data-testid="button-cancel-delete">İptal</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteArtworkMutation.mutate(artwork.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              data-testid="button-confirm-delete"
                            >
                              Sil
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <Palette className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
                  <p className="text-lg text-muted-foreground mb-4">
                    Henüz eser eklemediniz
                  </p>
                  <Button onClick={() => setIsAddingArtwork(true)} data-testid="button-add-first-artwork">
                    <Plus className="mr-2 h-5 w-5" />
                    İlk Eseri Ekle
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Orders Tab */}
          <TabsContent value="orders">
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-bold">Satın Alma Talepleri</CardTitle>
                <CardDescription>Eserlerinize yapılan satın alma taleplerine bakın</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {ordersLoading ? (
                  <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : orders && orders.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Eser</TableHead>
                          <TableHead>Alıcı</TableHead>
                          <TableHead>Fiyat</TableHead>
                          <TableHead>Durum</TableHead>
                          <TableHead>Tarih</TableHead>
                          <TableHead>Mesaj</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {orders.map((order) => (
                          <TableRow key={order.id}>
                            <TableCell className="font-medium">{order.artworkTitle}</TableCell>
                            <TableCell>{order.buyerEmail}</TableCell>
                            <TableCell>₺{order.price.toLocaleString('tr-TR')}</TableCell>
                            <TableCell>
                              <Badge variant={order.status === "pending" ? "default" : "secondary"}>
                                {order.status === "pending" ? "Beklemede" : "Tamamlandı"}
                              </Badge>
                            </TableCell>
                            <TableCell>{formatDistanceToNow(order.createdAt, { addSuffix: true, locale: tr })}</TableCell>
                            <TableCell>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedOrder(order)}
                              >
                                <MessageSquare className="h-4 w-4 mr-2" />
                                Gör
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <ShoppingCart className="mx-auto h-12 w-12 mb-2" />
                    <p>Henüz sipariş talebiniz yok</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Order Message Dialog */}
        <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh] glassmorphic bg-white/90 dark:bg-black/80 backdrop-blur-xl border border-white/30 dark:border-white/10 flex flex-col">
            {selectedOrder && (
              <div className="space-y-4 flex flex-col overflow-hidden">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold">{selectedOrder.artworkTitle}</DialogTitle>
                  <DialogDescription>
                    {selectedOrder.buyerEmail} - {formatDistanceToNow(selectedOrder.createdAt, { addSuffix: true, locale: tr })}
                  </DialogDescription>
                </DialogHeader>

                {/* Messages */}
                <ScrollArea className="w-full h-[400px] border rounded-lg" ref={scrollRef}>
                  <div className="space-y-4 p-4">
                    {/* Buyer's message */}
                    <div className="flex justify-start">
                      <div className="max-w-[80%] rounded-lg p-4 bg-gray-100 dark:bg-gray-800">
                        <div className="text-xs opacity-70 mb-1 font-semibold">Alıcı</div>
                        <p className="text-sm whitespace-pre-wrap">{selectedOrder.message}</p>
                      </div>
                    </div>

                    {/* All messages in conversation */}
                    {selectedOrder.messages?.map((msg) => {
                      const isArtistMessage = msg.isArtist;
                      return (
                        <div key={msg.id} className={`flex mb-4 ${isArtistMessage ? "justify-end" : "justify-start"}`}>
                          <div
                            className={`max-w-[80%] rounded-lg p-4 ${isArtistMessage
                                ? "gradient-primary text-white"
                                : "bg-gray-100 dark:bg-gray-800"
                              }`}
                          >
                            <div className={`text-xs mb-1 font-semibold ${isArtistMessage ? "opacity-90" : "opacity-70"}`}>
                              {isArtistMessage ? "Siz" : "Alıcı"}
                            </div>
                            <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                            <div className={`text-xs mt-2 ${isArtistMessage ? "opacity-75" : "opacity-70"}`}>
                              {formatDistanceToNow(msg.createdAt, { addSuffix: true, locale: tr })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>

                {/* Reply Form - Only for open conversations */}
                {!selectedOrder.isClosed && (
                  <div className="space-y-3 border-t pt-4">
                    <Label>Yanıt Yazın</Label>
                    <Textarea
                      placeholder="Alıcıya yanıt yazın..."
                      value={replyMessage}
                      onChange={(e) => setReplyMessage(e.target.value)}
                      className="min-h-[80px]"
                    />
                    <div className="flex gap-2 justify-between">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => closeOrderMutation.mutate()}
                        disabled={closeOrderMutation.isPending}
                      >
                        Sohbeti Kapat
                      </Button>
                      <Button
                        onClick={() => {
                          const msg = replyMessage.trim();
                          if (msg) {
                            setSelectedOrder(prev => {
                              if (!prev) return prev;
                              const updated = {
                                ...prev,
                                messages: [...(prev.messages || []), {
                                  id: Math.random().toString(),
                                  senderEmail: currentUser?.email || firebaseUser?.email || '',
                                  senderId: firebaseUser?.uid || currentUser?.id || '',
                                  isArtist: true,
                                  message: msg,
                                  createdAt: Date.now(),
                                }],
                              };
                              // Force scroll after state update
                              requestAnimationFrame(() => {
                                forceScrollToBottom();
                              });
                              return updated;
                            });
                            setReplyMessage("");
                            replyMutation.mutate(msg);
                          }
                        }}
                        disabled={!replyMessage.trim() || replyMutation.isPending}
                        className="gradient-primary text-white"
                      >
                        <MessageSquare className="h-4 w-4 mr-2" />
                        {replyMutation.isPending ? "Gönderiliyor..." : "Gönder"}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Closed conversation - Show delete button */}
                {selectedOrder.isClosed && (
                  <div className="space-y-3 border-t pt-4">
                    <div className="p-3 bg-yellow-100/50 dark:bg-yellow-900/20 border border-yellow-400/30 rounded-lg mb-3">
                      <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-300">🔒 Sohbet kapatıldı</p>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="w-full">
                          <Trash2 className="h-4 w-4 mr-2" />
                          Sohbeti Sil
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Sohbeti Sil</AlertDialogTitle>
                          <AlertDialogDescription>
                            Bu sohbeti silmek istediğinizden emin misiniz? Bu işlem geri alınamaz ve müşteri tarafında da silinecektir.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>İptal</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteOrderMutation.mutate()}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Sil
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
