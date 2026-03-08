import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Palette, Users, Heart, Award } from "lucide-react";
import { Link } from "wouter";

export default function About() {
  return (
    <div className="min-h-screen">
      {/* Hero Section - Vibrant */}
      <section className="relative py-32 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-400 via-cyan-300 to-pink-400 dark:from-purple-900 dark:via-cyan-900 dark:to-pink-900 opacity-20" />
        <div className="absolute top-20 left-10 w-80 h-80 rounded-full bg-gradient-to-br from-purple-400 to-cyan-400 opacity-15 blur-3xl animate-float" />
        <div className="absolute bottom-10 right-20 w-96 h-96 rounded-full bg-gradient-to-br from-pink-400 to-purple-400 opacity-15 blur-3xl animate-float" style={{ animationDelay: '1s' }} />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <h1 className="text-6xl md:text-7xl font-serif font-bold mb-6 gradient-text">
            FSAL Sanat Galerisi
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground leading-relaxed">
            Öğrencilerin eserlerini dünyayla buluşturan dijital platform
          </p>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-serif font-semibold mb-6">
                Misyonumuz
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed mb-4">
                FSAL Sanat Galerisi olarak, öğrencilerin yeteneklerini sergilemelerine
                ve eserlerini sanatseverlerle buluşturmalarına olanak tanıyan modern bir
                platform sunuyoruz.
              </p>
              <p className="text-lg text-muted-foreground leading-relaxed">
                Geleneksel galeri deneyimini dijital çağın kolaylıklarıyla birleştirerek,
                sanatı herkes için daha erişilebilir hale getiriyoruz.
              </p>
            </div>
            <div className="relative">
              <img 
                src="https://i.ibb.co/bM4pR8YC/Whats-App-mage-2025-11-23-at-18-36-05.jpg"
                alt="FSAL Sanat"
                className="w-full h-full object-cover rounded-lg shadow-lg"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-purple-100 via-cyan-100 to-pink-100 dark:from-purple-900/20 dark:via-cyan-900/20 dark:to-pink-900/20">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-serif font-bold text-center mb-16 gradient-text">
            Değerlerimiz
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="gradient-primary text-white shadow-2xl hover:shadow-3xl transform transition-all hover:scale-105 hover:-translate-y-2 card-3d">
              <CardContent className="p-8">
                <div className="bg-white/20 w-20 h-20 rounded-xl flex items-center justify-center mb-4 backdrop-blur-sm">
                  <Users className="h-10 w-10" />
                </div>
                <h3 className="text-2xl font-bold mb-3">Topluluk</h3>
                <p className="opacity-90 leading-relaxed">
                  Sanatçıları ve sanatseverleri bir araya getiren güçlü bir topluluk oluşturuyoruz.
                </p>
              </CardContent>
            </Card>

            <Card className="gradient-accent text-white shadow-2xl hover:shadow-3xl transform transition-all hover:scale-105 hover:-translate-y-2 card-3d">
              <CardContent className="p-8">
                <div className="bg-white/20 w-20 h-20 rounded-xl flex items-center justify-center mb-4 backdrop-blur-sm">
                  <Heart className="h-10 w-10" />
                </div>
                <h3 className="text-2xl font-bold mb-3">Tutku</h3>
                <p className="opacity-90 leading-relaxed">
                  Sanata olan tutkumuzla her projeyi özenle ele alıyor ve destekliyoruz.
                </p>
              </CardContent>
            </Card>

            <Card className="gradient-success text-white shadow-2xl hover:shadow-3xl transform transition-all hover:scale-105 hover:-translate-y-2 card-3d">
              <CardContent className="p-8">
                <div className="bg-white/20 w-20 h-20 rounded-xl flex items-center justify-center mb-4 backdrop-blur-sm">
                  <Award className="h-10 w-10" />
                </div>
                <h3 className="text-2xl font-bold mb-3">Kalite</h3>
                <p className="opacity-90 leading-relaxed">
                  Yüksek kaliteli sanat eserlerini titizlikle seçiyor ve sergiliyoruz.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-20 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-100/30 via-cyan-100/30 to-pink-100/30 dark:from-purple-900/20 dark:via-cyan-900/20 dark:to-pink-900/20" />
        <div className="absolute top-10 right-0 w-96 h-96 rounded-full bg-gradient-to-br from-cyan-400 to-purple-400 opacity-10 blur-3xl animate-float" style={{ animationDelay: '0.5s' }} />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <h2 className="text-4xl md:text-5xl font-serif font-bold mb-6 gradient-text">
            Bizimle İletişime Geçin
          </h2>
          <p className="text-lg text-muted-foreground mb-10">
            Sorularınız veya önerileriniz için destek ekibimizle iletişime geçebilirsiniz.
          </p>
          <Link href="/support" data-testid="link-support">
            <Button size="lg" className="gradient-warm text-white font-bold px-12 py-4 rounded-xl shadow-lg hover:shadow-2xl transition-all transform hover:scale-110 hover:-translate-y-1">
              Destek Ekibi
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
