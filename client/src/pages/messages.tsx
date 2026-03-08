import { useQuery, useMutation } from "@tanstack/react-query";
import { API_BASE_URL } from "@/lib/api";
import { Order } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";
import { MessageSquare } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

export default function Messages() {
  const { currentUser, firebaseUser } = useAuth();
  const { toast } = useToast();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [messageText, setMessageText] = useState("");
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

  const { data: orders, isLoading, refetch } = useQuery<Order[]>({
    queryKey: ["/api/my-orders"],
    queryFn: async () => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const res = await fetch(`${API_BASE_URL}/api/my-orders`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
    enabled: !!currentUser,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // Handle case when selected order is deleted by artist - check on dialog open only
  useEffect(() => {
    if (selectedOrder && orders) {
      const stillExists = orders.find(o => o.id === selectedOrder.id);
      if (!stillExists) {
        setSelectedOrder(null);
        toast({ title: "Sohbet sanatçı tarafından silindi" });
      }
    }
  }, [selectedOrder?.id, orders?.length]);

  // Auto-scroll to bottom whenever order is selected (dialog opens)
  useEffect(() => {
    if (selectedOrder) {
      scrollToBottom();
      setTimeout(() => scrollToBottom(), 80);
    }
  }, [selectedOrder]);


  const sendMessageMutation = useMutation({
    mutationFn: async (msg: string) => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("POST", `/api/orders/${selectedOrder!.id}/message`, { message: msg }, token);
    },
    onSuccess: async () => {
      toast({ title: "Mesaj gönderildi ✓" });
      // Hemen sunucudan yeni veri çek
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const res = await fetch(`${API_BASE_URL}/api/my-orders`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const newOrders = await res.json();
        queryClient.setQueryData(["/api/my-orders"], newOrders);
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

  return (
    <div className="min-h-screen py-12 px-4 bg-gradient-to-b from-transparent via-purple-100/20 dark:via-purple-900/15 to-transparent">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-5xl font-serif font-bold mb-2 gradient-text">Mesajlarım</h1>
          <p className="text-muted-foreground text-lg">Sanatçılarla sohbet edin</p>
          <div className="mt-4 p-4 bg-cyan-500/10 border border-cyan-400/30 rounded-lg">
            <p className="text-sm text-cyan-700 dark:text-cyan-300">
              💬 Galeri sayfasından eserlere mesaj gönderin ve burada sanatçılarla canlı sohbet edin
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : orders && orders.length > 0 ? (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card
                key={order.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => setSelectedOrder(order)}
              >
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{order.artworkTitle}</CardTitle>
                  <CardDescription>{order.buyerEmail}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm mb-2">Sanatçı: <span className="font-medium">{order.artworkTitle}</span></p>
                  <p className="text-sm text-muted-foreground line-clamp-2 bg-gray-50 dark:bg-gray-900 p-3 rounded">
                    {order.messages && order.messages.length > 0
                      ? order.messages[order.messages.length - 1].message
                      : order.message}
                  </p>
                  {!order.isClosed && (
                    <div className="mt-3 p-2 bg-gradient-to-r from-purple-100/50 to-cyan-100/50 dark:from-purple-900/30 dark:to-cyan-900/30 rounded">
                      <p className="text-xs font-semibold">💬 Devam eden sohbet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <MessageSquare className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
              <p className="text-lg text-muted-foreground">Henüz mesajınız yok</p>
            </CardContent>
          </Card>
        )}

        {/* Message Dialog */}
        <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh] glassmorphic bg-white/90 dark:bg-black/70 backdrop-blur-xl flex flex-col">
            {selectedOrder && (
              <div className="space-y-4 flex flex-col overflow-hidden">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold">{selectedOrder.artworkTitle}</DialogTitle>
                </DialogHeader>

                {/* Messages */}
                <ScrollArea className="w-full h-[400px] border rounded-lg" ref={scrollRef}>
                  <div className="space-y-4 p-4">
                    {/* Buyer's initial message */}
                    <div className="flex justify-start mb-4">
                      <div className="max-w-[80%] rounded-lg p-4 bg-gray-100 dark:bg-gray-800">
                        <div className="text-xs opacity-70 mb-1 font-semibold">Siz</div>
                        <p className="text-sm whitespace-pre-wrap">{selectedOrder.message}</p>
                        <div className="text-xs opacity-70 mt-2">
                          {formatDistanceToNow(selectedOrder.createdAt, { addSuffix: true, locale: tr })}
                        </div>
                      </div>
                    </div>

                    {/* All messages in conversation */}
                    {selectedOrder.messages?.map((msg) => {
                      const isUserMessage = !msg.isArtist;
                      return (
                        <div key={msg.id} className={`flex mb-4 ${isUserMessage ? "justify-start" : "justify-end"}`}>
                          <div
                            className={`max-w-[80%] rounded-lg p-4 ${isUserMessage
                                ? "bg-gray-100 dark:bg-gray-800"
                                : "gradient-primary text-white"
                              }`}
                          >
                            <div className={`text-xs mb-1 font-semibold ${isUserMessage ? "opacity-70" : "opacity-90"}`}>
                              {isUserMessage ? "Siz" : "Sanatçı"}
                            </div>
                            <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                            <div className={`text-xs mt-2 ${isUserMessage ? "opacity-70" : "opacity-75"}`}>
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
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      className="min-h-[80px]"
                    />
                    <Button
                      onClick={() => {
                        const msg = messageText.trim();
                        if (msg) {
                          setSelectedOrder(prev => {
                            if (!prev) return prev;
                            const updated = {
                              ...prev,
                              messages: [...(prev.messages || []), {
                                id: Math.random().toString(),
                                senderEmail: currentUser?.email || firebaseUser?.email || '',
                                senderId: firebaseUser?.uid || currentUser?.id || '',
                                isArtist: false,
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
                          setMessageText("");
                          sendMessageMutation.mutate(msg);
                        }
                      }}
                      disabled={!messageText.trim() || sendMessageMutation.isPending}
                      className="gradient-primary text-white w-full"
                    >
                      <MessageSquare className="h-4 w-4 mr-2" />
                      {sendMessageMutation.isPending ? "Gönderiliyor..." : "Gönder"}
                    </Button>
                  </div>
                )}

                {selectedOrder.isClosed && (
                  <div className="p-3 bg-yellow-100/50 dark:bg-yellow-900/20 border border-yellow-400/30 rounded-lg">
                    <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-300">🔒 Sohbet kapatıldı</p>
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
