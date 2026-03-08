import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { SupportTicket, InsertSupportTicket } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { MessageSquare, Send, AlertCircle, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function Support() {
  const { currentUser, firebaseUser } = useAuth();
  const { toast } = useToast();
  const [selectedTicket, setSelectedTicket] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [showNewTicketForm, setShowNewTicketForm] = useState(false);
  const [newTicketSubject, setNewTicketSubject] = useState("");
  const [newTicketMessage, setNewTicketMessage] = useState("");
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

  const { data: tickets, isLoading } = useQuery<SupportTicket[]>({
    queryKey: ["/api/support/tickets"],
    queryFn: async () => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const res = await fetch("/api/support/tickets", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
    enabled: !!currentUser,
  });

  const createTicketMutation = useMutation({
    mutationFn: async (data: InsertSupportTicket) => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("POST", "/api/support/tickets", data, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/support/tickets"] });
      toast({
        title: "Destek talebi oluşturuldu",
        description: "Ekibimiz en kısa sürede yanıt verecektir",
      });
      setShowNewTicketForm(false);
      setNewTicketSubject("");
      setNewTicketMessage("");
    },
    onError: () => {
      toast({
        title: "Hata",
        description: "Destek talebi oluşturulamadı",
        variant: "destructive",
      });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { ticketId: string; message: string }) => {
      const token = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      return apiRequest("POST", "/api/support/messages", data, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/support/tickets"] });
      setNewMessage("");
      toast({
        title: "Mesaj gönderildi",
      });
      // Chat'i en aşağıya kaydır
      setTimeout(() => scrollToBottom(), 100);
    },
    onError: () => {
      toast({
        title: "Hata",
        description: "Mesaj gönderilemedi",
        variant: "destructive",
      });
    },
  });

  const selectedTicketData = tickets?.find((t) => t.id === selectedTicket);
  const hasOpenTicket = tickets?.some((t) => t.status === "open" || t.status === "replied");

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    createTicketMutation.mutate({
      subject: newTicketSubject,
      message: newTicketMessage,
    });
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !newMessage.trim()) return;
    
    // Force scroll to bottom when message is sent
    requestAnimationFrame(() => {
      forceScrollToBottom();
    });
    
    sendMessageMutation.mutate({
      ticketId: selectedTicket,
      message: newMessage,
    });
  };

  // Auto-scroll to bottom whenever ticket is selected
  useEffect(() => {
    if (selectedTicket) {
      scrollToBottom();
      setTimeout(() => scrollToBottom(), 50);
    }
  }, [selectedTicket]);


  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      open: { variant: "default", label: "Açık" },
      replied: { variant: "secondary", label: "Yanıtlandı" },
      closed: { variant: "outline", label: "Kapalı" },
    };
    const config = variants[status] || variants.open;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-400 via-cyan-300 to-pink-400 dark:from-purple-900 dark:via-cyan-900 dark:to-pink-900 opacity-20" />
        <Card className="max-w-md glassmorphic bg-white/80 dark:bg-black/60 backdrop-blur-xl border border-white/30 dark:border-white/10 shadow-2xl relative z-10">
          <CardContent className="p-8 text-center">
            <AlertCircle className="mx-auto h-16 w-16 text-purple-500 dark:text-cyan-400 mb-4" />
            <p className="text-lg font-semibold mb-4">Destek almak için giriş yapmalısınız</p>
            <Link href="/login">
              <Button className="gradient-primary text-white font-bold w-full mt-4">Giriş Yap</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4 bg-gradient-to-b from-transparent via-purple-100/20 dark:via-purple-900/15 to-transparent">
      <div className="max-w-7xl mx-auto">
        <div className="mb-12">
          <h1 className="text-5xl font-serif font-bold mb-2 gradient-text">Destek</h1>
          <p className="text-muted-foreground text-lg">Size nasıl yardımcı olabiliriz?</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Tickets List */}
          <div className="lg:col-span-1">
            <Card className="glassmorphic bg-white/40 dark:bg-white/5 backdrop-blur-sm border border-purple-200/50 dark:border-purple-400/20 shadow-xl">
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4 bg-gradient-to-r from-purple-100/50 via-cyan-100/50 to-pink-100/50 dark:from-purple-900/30 dark:via-cyan-900/30 dark:to-pink-900/30 border-b border-white/20 dark:border-white/10">
                <CardTitle className="text-lg font-bold">Taleplerim</CardTitle>
                <Button
                  size="sm"
                  className="gradient-primary text-white font-bold"
                  onClick={() => setShowNewTicketForm(true)}
                  disabled={hasOpenTicket || showNewTicketForm}
                  data-testid="button-new-ticket"
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Yeni
                </Button>
              </CardHeader>
              <CardContent className="space-y-2">
                {showNewTicketForm && (
                  <form onSubmit={handleCreateTicket} className="space-y-3 p-4 bg-gradient-to-br from-purple-100/50 via-cyan-100/50 to-pink-100/50 dark:from-purple-900/30 dark:via-cyan-900/30 dark:to-pink-900/30 rounded-lg mb-3 border border-purple-200/30 dark:border-purple-400/20">
                    <div className="space-y-2">
                      <Label htmlFor="subject">Konu</Label>
                      <Input
                        id="subject"
                        value={newTicketSubject}
                        onChange={(e) => setNewTicketSubject(e.target.value)}
                        required
                        data-testid="input-subject"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="message">Mesaj</Label>
                      <Textarea
                        id="message"
                        rows={3}
                        value={newTicketMessage}
                        onChange={(e) => setNewTicketMessage(e.target.value)}
                        required
                        data-testid="textarea-message"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" size="sm" className="gradient-primary text-white font-bold" disabled={createTicketMutation.isPending} data-testid="button-create-ticket">
                        Oluştur
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="border-2 border-purple-300/50 dark:border-purple-400/30 hover:bg-purple-100/20 dark:hover:bg-purple-900/20"
                        onClick={() => setShowNewTicketForm(false)}
                        data-testid="button-cancel"
                      >
                        İptal
                      </Button>
                    </div>
                  </form>
                )}

                {hasOpenTicket && !showNewTicketForm && (
                  <div className="p-3 bg-muted/30 rounded-lg text-sm text-muted-foreground mb-2">
                    <Clock className="h-4 w-4 inline mr-2" />
                    Açık talebiniz varken yeni talep açamazsınız
                  </div>
                )}

                {isLoading ? (
                  [...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)
                ) : tickets && tickets.length > 0 ? (
                  tickets.map((ticket) => (
                    <button
                      key={ticket.id}
                      onClick={() => setSelectedTicket(ticket.id)}
                      className={`w-full p-4 rounded-lg text-left transition-all hover-elevate active-elevate-2 border border-transparent ${
                        selectedTicket === ticket.id ? "gradient-primary text-white border-purple-400/50 shadow-lg" : "bg-white/40 dark:bg-white/5 border-purple-200/30 dark:border-purple-400/20 hover:border-cyan-400/50"
                      }`}
                      data-testid={`ticket-${ticket.id}`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-semibold text-sm line-clamp-1">{ticket.subject}</h3>
                        {getStatusBadge(ticket.status)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(ticket.createdAt, { addSuffix: true, locale: tr })}
                      </p>
                    </button>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageSquare className="mx-auto h-12 w-12 mb-2" />
                    <p className="text-sm">Henüz talep yok</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Ticket Conversation */}
          <div className="lg:col-span-2">
            {selectedTicketData ? (
              <Card className="h-full flex flex-col">
                <CardHeader className="flex-shrink-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-xl">{selectedTicketData.subject}</CardTitle>
                      <CardDescription>
                        {formatDistanceToNow(selectedTicketData.createdAt, { addSuffix: true, locale: tr })}
                      </CardDescription>
                    </div>
                    {getStatusBadge(selectedTicketData.status)}
                  </div>
                  <div className="text-sm text-muted-foreground pt-2">
                    Bu talep {formatDistanceToNow(selectedTicketData.expiresAt, { addSuffix: true, locale: tr })} silinecek
                  </div>
                </CardHeader>
                <ScrollArea className="flex-1 min-h-[300px] max-h-[450px] border-y p-4" ref={scrollRef}>
                  <div className="space-y-4">
                    {selectedTicketData.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.isAdmin ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-lg p-3 ${
                            msg.isAdmin
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          }`}
                        >
                          <div className="text-xs opacity-70 mb-1">{msg.senderEmail}</div>
                          <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                          <div className="text-xs opacity-70 mt-1">
                            {formatDistanceToNow(msg.createdAt, { addSuffix: true, locale: tr })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
                {(selectedTicketData.status === "open" || selectedTicketData.status === "replied") && (
                  <CardContent className="flex-shrink-0 pt-4">
                    <form onSubmit={handleSendMessage} className="flex gap-2">
                      <Input
                        placeholder="Mesajınızı yazın..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        data-testid="input-new-message"
                      />
                      <Button
                        type="submit"
                        size="icon"
                        disabled={!newMessage.trim() || sendMessageMutation.isPending}
                        data-testid="button-send-message"
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    </form>
                  </CardContent>
                )}
              </Card>
            ) : (
              <Card className="h-full flex items-center justify-center">
                <CardContent className="text-center py-12">
                  <MessageSquare className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
                  <p className="text-lg text-muted-foreground">
                    Bir talep seçin veya yeni talep oluşturun
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
