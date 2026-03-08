import { useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import { useLocation } from "wouter";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);

      // Check if email is verified by calling the API
      const token = await userCredential.user.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        // Sign out the user for any error
        await auth.signOut();

        const errorData = await response.json().catch(() => ({}));

        if (errorData.code === "EMAIL_NOT_VERIFIED") {
          toast({
            title: "E-posta doğrulanmamış",
            description: "Lütfen e-postanıza gönderilen doğrulama kodunu kullanarak hesabınızı doğrulayın.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Giriş başarısız",
            description: errorData.message || "Hesap doğrulaması başarısız oldu.",
            variant: "destructive",
          });
        }
        setLoading(false);
        return;
      }

      toast({
        title: "Giriş başarılı",
        description: "Hoş geldiniz!",
      });
      setLocation("/");
    } catch (error: any) {
      // Check if this is a Firebase auth error or a network/server error
      if (error.code && error.code.startsWith("auth/")) {
        // Firebase authentication error
        let errorMessage = "E-posta veya şifre hatalı";
        if (error.code === "auth/user-not-found") {
          errorMessage = "Bu e-posta adresine kayıtlı hesap bulunamadı";
        } else if (error.code === "auth/wrong-password") {
          errorMessage = "Şifre yanlış";
        } else if (error.code === "auth/invalid-email") {
          errorMessage = "Geçersiz e-posta adresi";
        } else if (error.code === "auth/user-disabled") {
          errorMessage = "Bu hesap devre dışı bırakılmıştır";
        }
        toast({
          title: "Giriş başarısız",
          description: errorMessage,
          variant: "destructive",
        });
      } else {
        // Network or server error - sign out the user
        try {
          await auth.signOut();
        } catch (signOutError) {
          console.error("Error signing out:", signOutError);
        }
        toast({
          title: "Bağlantı hatası",
          description: "Sunucuya bağlanılamadı. Lütfen internet bağlantınızı kontrol edin ve tekrar deneyin.",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Gradient Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-400 via-blue-300 to-cyan-300 dark:from-purple-900 dark:via-blue-900 dark:to-cyan-900 opacity-20" />
      <div className="absolute top-20 left-10 w-64 h-64 rounded-full bg-gradient-to-br from-purple-400 to-cyan-400 opacity-15 blur-3xl animate-float" />
      <div className="absolute bottom-20 right-10 w-72 h-72 rounded-full bg-gradient-to-br from-pink-400 to-purple-400 opacity-15 blur-3xl animate-float" style={{ animationDelay: '1s' }} />

      <Card className="w-full max-w-md glassmorphic bg-white/80 dark:bg-black/60 backdrop-blur-xl border border-white/30 dark:border-white/10 shadow-2xl relative z-10">
        <CardHeader className="space-y-2 bg-gradient-to-r from-purple-100/50 via-cyan-100/50 to-pink-100/50 dark:from-purple-900/30 dark:via-cyan-900/30 dark:to-pink-900/30 border-b border-white/20 dark:border-white/10">
          <CardTitle className="text-3xl font-serif gradient-text">Giriş Yap</CardTitle>
          <CardDescription>FSAL Sanat Galerisi hesabınıza erişin</CardDescription>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="font-semibold">E-posta</Label>
              <Input
                id="email"
                type="email"
                placeholder="ornek@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="border-2 border-purple-300/50 dark:border-purple-400/30 focus:border-cyan-400 dark:focus:border-cyan-400 bg-white/50 dark:bg-white/5 rounded-lg transition-all"
                data-testid="input-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="font-semibold">Şifre</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="border-2 border-purple-300/50 dark:border-purple-400/30 focus:border-cyan-400 dark:focus:border-cyan-400 bg-white/50 dark:bg-white/5 rounded-lg transition-all"
                data-testid="input-password"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4 pt-6">
            <Button
              type="submit"
              className="w-full gradient-primary text-white font-bold py-3 rounded-lg shadow-lg hover:shadow-2xl transition-all transform hover:scale-105"
              disabled={loading}
              data-testid="button-login"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Giriş yapılıyor...
                </>
              ) : (
                "Giriş Yap"
              )}
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              Hesabınız yok mu?{" "}
              <button
                type="button"
                onClick={() => setLocation("/register")}
                className="text-cyan-500 dark:text-cyan-400 font-bold hover:text-purple-500 dark:hover:text-purple-400 transition-colors"
                data-testid="link-register"
              >
                Kayıt Ol
              </button>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
