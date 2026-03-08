import { useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export default function Register() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState<"register" | "verify">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast({
        title: "Hata",
        description: "Şifreler eşleşmiyor",
        variant: "destructive",
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: "Hata",
        description: "Şifre en az 6 karakter olmalı",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Kayıt başarılı",
          description: "E-postanıza gönderilen doğrulama kodunu girin",
        });
        setVerificationCode("");
        setStep("verify");
      } else {
        const error = await response.json();

        // If email already exists but not verified, show verification step
        if (error.code === "EMAIL_ALREADY_VERIFIED") {
          toast({
            title: "Kayıt başarısız",
            description: error.message,
            variant: "destructive",
          });
          setLocation("/login");
        } else if (error.code === "EMAIL_IN_USE") {
          toast({
            title: "Kayıt başarısız",
            description: error.message,
            variant: "destructive",
          });
        } else {
          toast({
            title: "Kayıt başarısız",
            description: error.message || "Bir hata oluştu",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      toast({
        title: "Kayıt başarısız",
        description: "Bir hata oluştu",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();

    if (verificationCode.length !== 6) {
      toast({
        title: "Hata",
        description: "Doğrulama kodu 6 haneli olmalı",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: verificationCode }),
      });

      if (response.ok) {
        toast({
          title: "E-posta doğrulandı",
          description: "Hesabınız aktif edildi. Şimdi giriş yapabilirsiniz.",
        });
        setLocation("/login");
      } else {
        const error = await response.json();
        toast({
          title: "Doğrulama başarısız",
          description: error.message || "Geçersiz veya süresi dolmuş kod",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Doğrulama başarısız",
        description: "Bir hata oluştu",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Gradient Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-400 via-cyan-300 to-pink-400 dark:from-purple-900 dark:via-cyan-900 dark:to-pink-900 opacity-20" />
      <div className="absolute top-20 left-10 w-64 h-64 rounded-full bg-gradient-to-br from-purple-400 to-cyan-400 opacity-15 blur-3xl animate-float" />
      <div className="absolute bottom-20 right-10 w-72 h-72 rounded-full bg-gradient-to-br from-pink-400 to-purple-400 opacity-15 blur-3xl animate-float" style={{ animationDelay: '1s' }} />

      <Card className="w-full max-w-md glassmorphic bg-white/80 dark:bg-black/60 backdrop-blur-xl border border-white/30 dark:border-white/10 shadow-2xl relative z-10">
        {step === "register" ? (
          <>
            <CardHeader className="space-y-2 bg-gradient-to-r from-purple-100/50 via-cyan-100/50 to-pink-100/50 dark:from-purple-900/30 dark:via-cyan-900/30 dark:to-pink-900/30 border-b border-white/20 dark:border-white/10">
              <CardTitle className="text-3xl font-serif gradient-text">Kayıt Ol</CardTitle>
              <CardDescription>FSAL Sanat Galerisi'ne katılın</CardDescription>
            </CardHeader>
            <form onSubmit={handleRegister}>
              <CardContent className="space-y-4 pt-6">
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
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="font-semibold">Şifre Tekrar</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="border-2 border-purple-300/50 dark:border-purple-400/30 focus:border-cyan-400 dark:focus:border-cyan-400 bg-white/50 dark:bg-white/5 rounded-lg transition-all"
                    data-testid="input-confirm-password"
                  />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-4 pt-6">
                <Button
                  type="submit"
                  className="w-full gradient-primary text-white font-bold py-3 rounded-lg shadow-lg hover:shadow-2xl transition-all transform hover:scale-105"
                  disabled={loading}
                  data-testid="button-register"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Kayıt yapılıyor...
                    </>
                  ) : (
                    "Kayıt Ol"
                  )}
                </Button>
                <p className="text-sm text-muted-foreground text-center">
                  Zaten hesabınız var mı?{" "}
                  <button
                    type="button"
                    onClick={() => setLocation("/login")}
                    className="text-cyan-500 dark:text-cyan-400 font-bold hover:text-purple-500 dark:hover:text-purple-400 transition-colors"
                    data-testid="link-login"
                  >
                    Giriş Yap
                  </button>
                </p>
              </CardFooter>
            </form>
          </>
        ) : (
          <>
            <CardHeader className="space-y-2 bg-gradient-to-r from-purple-100/50 via-cyan-100/50 to-pink-100/50 dark:from-purple-900/30 dark:via-cyan-900/30 dark:to-pink-900/30 border-b border-white/20 dark:border-white/10">
              <CardTitle className="text-3xl font-serif gradient-text">Doğrulama</CardTitle>
              <CardDescription>
                {email} adresine gönderilen kodu girin
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleVerify}>
              <CardContent className="space-y-6 pt-8">
                <div className="flex justify-center">
                  <InputOTP
                    maxLength={6}
                    value={verificationCode}
                    onChange={setVerificationCode}
                    data-testid="input-verification-code"
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-4 pt-6">
                <Button
                  type="submit"
                  className="w-full gradient-primary text-white font-bold py-3 rounded-lg shadow-lg hover:shadow-2xl transition-all transform hover:scale-105"
                  disabled={loading || verificationCode.length !== 6}
                  data-testid="button-verify"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Doğrulanıyor...
                    </>
                  ) : (
                    "Doğrula"
                  )}
                </Button>
                <button
                  type="button"
                  onClick={() => setStep("register")}
                  className="text-sm text-cyan-500 dark:text-cyan-400 hover:text-purple-500 dark:hover:text-purple-400 transition-colors font-semibold"
                  data-testid="link-back-to-register"
                >
                  ← Geri dön
                </button>
              </CardFooter>
            </form>
          </>
        )}
      </Card>
    </div>
  );
}
