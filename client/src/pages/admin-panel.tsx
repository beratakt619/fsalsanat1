import { useQuery, useMutation } from "@tanstack/react-query";
import { User, SupportTicket, UpdateUserRole, Order, Artwork } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Users, MessageSquare, Palette, Shield, Send, AlertCircle, X, Check, Trash2, ShoppingCart } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function AdminPanel() {
  const { currentUser, firebaseUser } = useAuth();
  const { toast } = useToast();
  const [selectedTicket, setSelectedTicket] = useState<string | null>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [viewMessagesTicketId, setViewMessagesTicketId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderReplyMessage, setOrderReplyMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const orderScrollRef = useRef<HTMLDivElement>(null);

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

  const scrollOrderToBottom = () => {
    if (orderScrollRef.current) {
      const viewport = orderScrollRef.current.querySelector('[data-radix-scroll-area-viewport]') as HTMLElement;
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

  const forceScrollOrderToBottom = () => {
    setTimeout(() => {
      scrollOrderToBottom();
    }, 100); // Increased timeout for reliability
  };

  const { data: users, isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const res = await fetch("/api/admin/users", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
    enabled: currentUser?.role === "admin",
  });

  const { data: tickets, isLoading: ticketsLoading } = useQuery<SupportTicket[]>({
    queryKey: ["/api/admin/support/tickets"],
    queryFn: async () => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const res = await fetch("/api/admin/support/tickets", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
    enabled: currentUser?.role === "admin",
  });

  const { data: adminArtworks, isLoading: artworksLoading } = useQuery<Artwork[]>({
    queryKey: ["/api/admin/artworks"],
    queryFn: async () => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const res = await fetch("/api/admin/artworks", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
    enabled: currentUser?.role === "admin",
  });

  const { data: adminOrders, isLoading: ordersLoading } = useQuery<Order[]>({
    queryKey: ["/api/admin/orders"],
    queryFn: async () => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const res = await fetch("/api/admin/orders", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
    enabled: currentUser?.role === "admin",
  });

  const updateRoleMutation = useMutation({
    mutationFn: async (data: UpdateUserRole) => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("POST", "/api/admin/users/role", data, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Rol güncellendi",
      });
    },
    onError: () => {
      toast({
        title: "Hata",
        description: "Rol güncellenemedi",
        variant: "destructive",
      });
    },
  });

  const replyTicketMutation = useMutation({
    mutationFn: async (data: { ticketId: string; message: string }) => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("POST", "/api/admin/support/reply", data, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/support/tickets"] });
      setSelectedTicket(null);
      setReplyMessage("");
      toast({ title: "Yanıt gönderildi" });
      // Chat'i en aşağıya kaydır (eğer mesajlar dialogu açıksa)
      if (viewMessagesTicketId) {
        setTimeout(() => scrollToBottom(), 100);
      }
    },
    onError: () => {
      toast({
        title: "Hata",
        description: "Yanıt gönderilemedi",
        variant: "destructive",
      });
    },
  });

  const replyOrderMutation = useMutation({
    mutationFn: async (msg: string) => {
      if (!selectedOrder) throw new Error("Sipariş seçilmedi");
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("POST", `/api/orders/${selectedOrder.id}/reply`, { message: msg }, token);
    },
    onSuccess: async () => {
      toast({ title: "Mesaj gönderildi ✓" });
      setOrderReplyMessage("");
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const res = await fetch("/api/admin/orders", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const newOrders = await res.json();
        queryClient.setQueryData(["/api/admin/orders"], newOrders);
        const updatedOrder = newOrders.find((o: Order) => o.id === selectedOrder?.id);
        if (updatedOrder) {
          setSelectedOrder(updatedOrder);
          // Chat'i en aşağıya kaydır
          setTimeout(() => scrollOrderToBottom(), 100);
        }
      }
    },
    onError: (error: any) => {
      const errorMsg = error?.response?.data?.message || error?.message || "Mesaj gönderilemedi";
      toast({ title: "Hata", description: errorMsg, variant: "destructive" });
    },
  });

  const closeTicketMutation = useMutation({
    mutationFn: async (ticketId: string) => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("POST", "/api/admin/support/close", { ticketId }, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/support/tickets"] });
      toast({ title: "Talep kapatıldı" });
    },
  });

  const deleteTicketMutation = useMutation({
    mutationFn: async (ticketId: string) => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("DELETE", `/api/admin/support/${ticketId}`, {}, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/support/tickets"] });
      toast({ title: "Talep silindi" });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("DELETE", `/api/admin/users/${userId}`, {}, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Kullanıcı silindi" });
    },
  });

  const deleteArtworkMutation = useMutation({
    mutationFn: async (artworkId: string) => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("DELETE", `/api/admin/artworks/${artworkId}`, {}, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/artworks"] });
      toast({ title: "Eser silindi" });
    },
    onError: () => {
      toast({
        title: "Hata",
        description: "Eser silinemedi",
        variant: "destructive",
      });
    },
  });

  const viewingTicketData = tickets?.find((t) => t.id === viewMessagesTicketId);

  // Auto-scroll to bottom whenever support ticket is selected (dialog opens)
  useEffect(() => {
    if (viewMessagesTicketId) {
      scrollToBottom();
      setTimeout(() => scrollToBottom(), 80);
    }
  }, [viewMessagesTicketId]);

  // Auto-scroll to bottom whenever order is selected (dialog opens)
  useEffect(() => {
    if (selectedOrder) {
      scrollOrderToBottom();
      setTimeout(() => scrollOrderToBottom(), 80);
    }
  }, [selectedOrder]);


  if (!currentUser || currentUser.role !== "admin") {
    return (
      <div className="min-h-screen py-12 px-4">
        <Card className="max-w-md mx-auto mt-20">
          <CardContent className="p-8 text-center">
            <Shield className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p>Bu sayfaya erişim yetkiniz yok</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selectedTicketData = tickets?.find((t) => t.id === selectedTicket);
  const openTickets = tickets?.filter((t) => t.status === "open" || t.status === "replied") || [];

  return (
    <div className="min-h-screen py-12 px-4 bg-gradient-to-b from-transparent via-purple-100/20 dark:via-purple-900/15 to-transparent">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-5xl font-serif font-bold mb-2 gradient-text">Admin Paneli</h1>
          <p className="text-muted-foreground text-lg">Sistem yönetimi</p>
        </div>

        <Tabs defaultValue="users" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="users" className="gap-2">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Kullanıcılar</span>
            </TabsTrigger>
            <TabsTrigger value="orders" className="gap-2">
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">Mesajlar</span>
            </TabsTrigger>
            <TabsTrigger value="support" className="gap-2">
              <MessageSquare className="h-4 w-4" />
              <span className="hidden sm:inline">Destek</span>
            </TabsTrigger>
            <TabsTrigger value="artworks" className="gap-2">
              <Palette className="h-4 w-4" />
              <span className="hidden sm:inline">Eserler</span>
            </TabsTrigger>
          </TabsList>

          {/* Orders Tab */}
          <TabsContent value="orders">
            <Card className="glassmorphic bg-white/40 dark:bg-white/5 border border-purple-200/50 dark:border-purple-400/20 shadow-xl">
              <CardHeader className="bg-gradient-to-r from-purple-100/50 via-cyan-100/50 to-pink-100/50 dark:from-purple-900/30 dark:via-cyan-900/30 dark:to-pink-900/30 border-b border-white/20">
                <CardTitle className="text-2xl font-bold">Sanatçı Mesajları</CardTitle>
                <CardDescription>Sanatçı-müşteri sohbetlerini yönetin</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {ordersLoading ? (
                  <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : adminOrders && adminOrders.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Eser</TableHead>
                          <TableHead>Alıcı</TableHead>
                          <TableHead>Sanatçı</TableHead>
                          <TableHead>Fiyat</TableHead>
                          <TableHead>Durum</TableHead>
                          <TableHead>Tarih</TableHead>
                          <TableHead>Mesaj</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {adminOrders.map((order) => (
                          <TableRow key={order.id}>
                            <TableCell className="font-medium">{order.artworkTitle}</TableCell>
                            <TableCell>{order.buyerEmail}</TableCell>
                            <TableCell className="text-sm">
                              {order.artistName && order.artistName !== "Unknown" ? (
                                <>
                                  <div className="font-medium">{order.artistName}</div>
                                  <div className="text-muted-foreground text-xs">{order.artistEmail}</div>
                                </>
                              ) : (
                                <div className="text-muted-foreground">{order.artistEmail}</div>
                              )}
                            </TableCell>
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
                    <p>Mesaj bulunamadı</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="gradient-primary text-white shadow-2xl">
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="bg-white/20 p-3 rounded-lg">
                    <Users className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-3xl font-bold">{users?.length || 0}</div>
                    <div className="opacity-90">Toplam Kullanıcı</div>
                  </div>
                </CardContent>
              </Card>

              <Card className="gradient-accent text-white shadow-2xl">
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="bg-white/20 p-3 rounded-lg">
                    <Palette className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-3xl font-bold">
                      {users?.filter((u) => u.role === "artist").length || 0}
                    </div>
                    <div className="opacity-90">Sanatçı</div>
                  </div>
                </CardContent>
              </Card>

              <Card className="gradient-success text-white shadow-2xl">
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="bg-white/20 p-3 rounded-lg">
                    <MessageSquare className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-3xl font-bold">{openTickets.length}</div>
                    <div className="opacity-90">Açık Talep</div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* User Management */}
            <Card className="glassmorphic bg-white/40 dark:bg-white/5 border border-purple-200/50 dark:border-purple-400/20 shadow-xl">
              <CardHeader className="bg-gradient-to-r from-purple-100/50 via-cyan-100/50 to-pink-100/50 dark:from-purple-900/30 dark:via-cyan-900/30 dark:to-pink-900/30 border-b border-white/20">
                <CardTitle className="text-2xl font-bold">Kullanıcı Yönetimi</CardTitle>
                <CardDescription>Kullanıcı rollerini yönetin</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {usersLoading ? (
                  <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : users && users.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>E-posta</TableHead>
                          <TableHead>Rol</TableHead>
                          <TableHead>Kayıt Tarihi</TableHead>
                          <TableHead>İşlemler</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {users.map((user) => (
                          <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                            <TableCell className="font-medium">{user.email}</TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  user.role === "admin"
                                    ? "destructive"
                                    : user.role === "artist"
                                    ? "default"
                                    : "secondary"
                                }
                              >
                                {user.role === "admin" ? "Admin" : user.role === "artist" ? "Sanatçı" : "Kullanıcı"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {formatDistanceToNow(user.createdAt, { addSuffix: true, locale: tr })}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2 items-center">
                                <Select
                                  value={user.role}
                                  onValueChange={(role) =>
                                    updateRoleMutation.mutate({
                                      userId: user.id,
                                      role: role as "admin" | "artist" | "user",
                                    })
                                  }
                                  disabled={user.id === currentUser.id}
                                >
                                  <SelectTrigger className="w-32" data-testid={`select-role-${user.id}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="admin">Admin</SelectItem>
                                    <SelectItem value="artist">Sanatçı</SelectItem>
                                    <SelectItem value="user">Kullanıcı</SelectItem>
                                  </SelectContent>
                                </Select>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => deleteUserMutation.mutate(user.id)}
                                  disabled={user.id === currentUser.id || deleteUserMutation.isPending}
                                  className="text-red-500 hover:text-red-600"
                                  data-testid={`button-delete-user-${user.id}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="mx-auto h-12 w-12 mb-2" />
                    <p>Kullanıcı bulunamadı</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Artworks Tab */}
          <TabsContent value="artworks">
            <Card className="glassmorphic bg-white/40 dark:bg-white/5 border border-purple-200/50 dark:border-purple-400/20 shadow-xl">
              <CardHeader className="bg-gradient-to-r from-purple-100/50 via-cyan-100/50 to-pink-100/50 dark:from-purple-900/30 dark:via-cyan-900/30 dark:to-pink-900/30 border-b border-white/20">
                <CardTitle className="text-2xl font-bold">Tüm Eserler</CardTitle>
                <CardDescription>Galeriye yüklenen tüm eserler</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {artworksLoading ? (
                  <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : adminArtworks && adminArtworks.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Başlık</TableHead>
                          <TableHead>Sanatçı</TableHead>
                          <TableHead>Fiyat</TableHead>
                          <TableHead>Tarih</TableHead>
                          <TableHead>İşlem</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {adminArtworks.map((artwork) => (
                          <TableRow key={artwork.id}>
                            <TableCell className="font-medium">{artwork.title}</TableCell>
                            <TableCell>{artwork.artistName}</TableCell>
                            <TableCell>₺{artwork.price.toLocaleString('tr-TR')}</TableCell>
                            <TableCell>{formatDistanceToNow(artwork.createdAt, { addSuffix: true, locale: tr })}</TableCell>
                            <TableCell>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    className="text-red-600 hover:text-red-700"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Sil
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Eseri Sil</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      "{artwork.title}" isimli eseri silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>İptal</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => deleteArtworkMutation.mutate(artwork.id)}
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                      Sil
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Palette className="mx-auto h-12 w-12 mb-2" />
                    <p>Eser bulunamadı</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Support Tab */}
          <TabsContent value="support">
            <Card>
              <CardHeader>
                <CardTitle>Destek Talepleri</CardTitle>
                <CardDescription>Kullanıcı taleplerine yanıt verin</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {ticketsLoading ? (
                  <div className="space-y-2">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-20 w-full" />
                    ))}
                  </div>
                ) : tickets && tickets.length > 0 ? (
                  <div className="space-y-4">
                    {tickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="p-4 rounded-lg border hover-elevate"
                        data-testid={`ticket-${ticket.id}`}
                      >
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold">{ticket.subject}</h3>
                              <Badge
                                variant={
                                  ticket.status === "open"
                                    ? "default"
                                    : ticket.status === "replied"
                                    ? "secondary"
                                    : "outline"
                                }
                              >
                                {ticket.status === "open"
                                  ? "Açık"
                                  : ticket.status === "replied"
                                  ? "Yanıtlandı"
                                  : "Kapalı"}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">{ticket.userEmail}</p>
                            <p className="text-sm">{ticket.messages[0]?.message}</p>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {formatDistanceToNow(ticket.createdAt, { addSuffix: true, locale: tr })}
                          </div>
                        </div>

                        {selectedTicket === ticket.id ? (
                          <div className="space-y-3 pt-3 border-t">
                            <div className="space-y-2">
                              <Label htmlFor={`reply-${ticket.id}`}>Yanıtınız</Label>
                              <Textarea
                                id={`reply-${ticket.id}`}
                                value={replyMessage}
                                onChange={(e) => setReplyMessage(e.target.value)}
                                rows={4}
                                placeholder="Yanıtınızı yazın..."
                                data-testid="textarea-reply"
                              />
                            </div>
                            <div className="flex gap-2">
                              <Button
                                onClick={() => {
                                  // Force scroll to bottom when message is sent
                                  if (viewMessagesTicketId) {
                                    requestAnimationFrame(() => {
                                      forceScrollToBottom();
                                    });
                                  }
                                  replyTicketMutation.mutate({
                                    ticketId: ticket.id,
                                    message: replyMessage,
                                  });
                                }}
                                disabled={!replyMessage.trim() || replyTicketMutation.isPending}
                                data-testid="button-send-reply"
                              >
                                <Send className="h-4 w-4 mr-2" />
                                Gönder
                              </Button>
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setSelectedTicket(null);
                                  setReplyMessage("");
                                }}
                                data-testid="button-cancel-reply"
                              >
                                İptal
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex gap-2 flex-wrap">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setViewMessagesTicketId(ticket.id)}
                              data-testid={`button-view-messages-${ticket.id}`}
                            >
                              <MessageSquare className="h-4 w-4 mr-2" />
                              Chat Aç
                            </Button>
                            {(ticket.status === "open" || ticket.status === "replied") && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => closeTicketMutation.mutate(ticket.id)}
                                disabled={closeTicketMutation.isPending}
                                data-testid={`button-close-${ticket.id}`}
                              >
                                <Check className="h-4 w-4 mr-2" />
                                Kapat
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deleteTicketMutation.mutate(ticket.id)}
                              disabled={deleteTicketMutation.isPending}
                              className="text-red-500 hover:text-red-600"
                              data-testid={`button-delete-${ticket.id}`}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Sil
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageSquare className="mx-auto h-12 w-12 mb-2" />
                    <p>Destek talebi bulunamadı</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>

        {/* Order Message Dialog */}
        <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] glassmorphic bg-white/90 dark:bg-black/70 backdrop-blur-xl border border-white/30 dark:border-white/10 flex flex-col">
            {selectedOrder && (
              <div className="space-y-4 flex flex-col overflow-hidden">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold">{selectedOrder.artworkTitle}</DialogTitle>
                  <DialogDescription>
                    {selectedOrder.buyerEmail} - {formatDistanceToNow(selectedOrder.createdAt, { addSuffix: true, locale: tr })}
                  </DialogDescription>
                </DialogHeader>

                {/* Messages */}
                <ScrollArea className="w-full h-[400px] border rounded-lg" ref={orderScrollRef}>
                  <div className="space-y-4 p-4">
                    {/* Buyer's initial message */}
                    <div className="flex justify-start mb-4">
                      <div className="max-w-[80%] rounded-lg p-4 bg-gray-100 dark:bg-gray-800">
                        <div className="text-xs opacity-70 mb-1 font-semibold">Alıcı</div>
                        <p className="text-sm whitespace-pre-wrap">{selectedOrder.message}</p>
                        <div className="text-xs opacity-70 mt-2">
                          {formatDistanceToNow(selectedOrder.createdAt, { addSuffix: true, locale: tr })}
                        </div>
                      </div>
                    </div>

                    {/* All messages */}
                    {selectedOrder.messages?.map((msg) => {
                      const isAdminMessage = msg.isAdmin === true;
                      const isArtistMessage = msg.isArtist === true;
                      
                      let senderLabel = "Alıcı";
                      let bgClass = "bg-gray-100 dark:bg-gray-800";
                      let alignment = "justify-start";
                      let textColor = "";
                      
                      if (isAdminMessage) {
                        senderLabel = "Siz";
                        bgClass = "bg-blue-500/20 dark:bg-blue-900/20 border border-blue-400 dark:border-blue-600";
                        alignment = "justify-start";
                        textColor = "text-blue-700 dark:text-blue-300";
                      } else if (isArtistMessage) {
                        senderLabel = "Sanatçı";
                        bgClass = "gradient-primary text-white";
                        alignment = "justify-end";
                      }
                      
                      return (
                        <div key={msg.id} className={`flex mb-4 ${alignment}`}>
                          <div
                            className={`max-w-[80%] rounded-lg p-4 ${bgClass} ${isArtistMessage ? "text-white" : ""}`}
                          >
                            <div className={`text-xs mb-1 font-semibold ${isAdminMessage ? textColor : isArtistMessage ? "opacity-90" : "opacity-70"}`}>
                              {senderLabel}
                            </div>
                            <p className={`text-sm whitespace-pre-wrap ${isArtistMessage ? "text-white" : ""}`}>{msg.message}</p>
                            <div className={`text-xs mt-2 ${isAdminMessage ? textColor : isArtistMessage ? "opacity-75" : "opacity-70"}`}>
                              {formatDistanceToNow(msg.createdAt, { addSuffix: true, locale: tr })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>

                {/* Reply Form */}
                {!selectedOrder.isClosed && (
                  <div className="space-y-3 border-t pt-4">
                    <Label>Yanıt Yazın</Label>
                    <Textarea
                      placeholder="Sanatçıya yanıt yazın..."
                      value={orderReplyMessage}
                      onChange={(e) => setOrderReplyMessage(e.target.value)}
                      className="min-h-[80px]"
                    />
                    <div className="flex gap-2 justify-end">
                      <Button
                        variant="outline"
                        onClick={() => setSelectedOrder(null)}
                      >
                        Kapat
                      </Button>
                      <Button
                        onClick={() => {
                          const msg = orderReplyMessage.trim();
                          if (msg) {
                            // Force scroll to bottom when message is sent
                            requestAnimationFrame(() => {
                              forceScrollOrderToBottom();
                            });
                            replyOrderMutation.mutate(msg);
                          }
                        }}
                        disabled={!orderReplyMessage.trim() || replyOrderMutation.isPending}
                        className="gradient-primary text-white"
                      >
                        {replyOrderMutation.isPending ? "Gönderiliyor..." : "Gönder"}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="text-sm">
                  <p className="font-semibold">Fiyat: ₺{selectedOrder.price.toLocaleString('tr-TR')}</p>
                  <p className="text-muted-foreground">Durum: {selectedOrder.status === "pending" ? "Beklemede" : "Tamamlandı"}</p>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Messages Dialog */}
        <Dialog open={!!viewMessagesTicketId} onOpenChange={(open) => !open && setViewMessagesTicketId(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] glassmorphic bg-white/90 dark:bg-black/70 backdrop-blur-xl border border-white/30 dark:border-white/10 flex flex-col">
            {tickets && viewMessagesTicketId && (
              (() => {
                const ticket = tickets.find((t) => t.id === viewMessagesTicketId);
                return ticket ? (
                  <div className="space-y-4 flex flex-col overflow-hidden">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-bold">{ticket.subject}</DialogTitle>
                      <DialogDescription>
                        {ticket.userEmail} - {ticket.messages.length} mesaj
                      </DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="w-full h-[400px] border rounded-lg" ref={scrollRef}>
                      <div className="space-y-4 p-4">
                        {ticket.messages.map((msg) => (
                          <div
                            key={msg.id}
                            className={`flex ${msg.isAdmin ? "justify-end" : "justify-start"} mb-4`}
                          >
                            <div
                              className={`max-w-[80%] rounded-lg p-4 ${
                                msg.isAdmin
                                  ? "gradient-primary text-white"
                                  : "bg-gray-100 dark:bg-gray-800"
                              }`}
                            >
                              <div className={`text-xs mb-1 font-semibold ${msg.isAdmin ? "opacity-90" : "opacity-70"}`}>
                                {msg.senderEmail}
                              </div>
                              <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                              <div className={`text-xs mt-2 ${msg.isAdmin ? "opacity-75" : "opacity-70"}`}>
                                {formatDistanceToNow(msg.createdAt, {
                                  addSuffix: true,
                                  locale: tr,
                                })}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>

                    {/* Reply Form */}
                    {ticket.status === "open" || ticket.status === "replied" ? (
                      <div className="space-y-3 border-t pt-4">
                        <Label>Yanıt Yazın</Label>
                        <Textarea
                          placeholder="Kullanıcıya yanıt yazın..."
                          value={replyMessage}
                          onChange={(e) => setReplyMessage(e.target.value)}
                          className="min-h-[80px]"
                        />
                        <div className="flex gap-2 justify-end">
                          <Button
                            variant="outline"
                            onClick={() => {
                              setViewMessagesTicketId(null);
                              setReplyMessage("");
                            }}
                          >
                            İptal
                          </Button>
                          <Button
                            onClick={() => {
                              const msg = replyMessage.trim();
                              if (msg) {
                                // Force scroll to bottom when message is sent
                                requestAnimationFrame(() => {
                                  forceScrollToBottom();
                                });
                                replyTicketMutation.mutate({
                                  ticketId: ticket.id,
                                  message: msg,
                                });
                              }
                            }}
                            disabled={!replyMessage.trim() || replyTicketMutation.isPending}
                            className="gradient-primary text-white"
                          >
                            {replyTicketMutation.isPending ? "Gönderiliyor..." : "Gönder"}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 bg-yellow-100/50 dark:bg-yellow-900/20 border border-yellow-400/30 rounded-lg">
                        <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-300">🔒 Talep kapatıldı</p>
                      </div>
                    )}
                  </div>
                ) : null;
              })()
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
