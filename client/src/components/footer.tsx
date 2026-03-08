import { Mail, Phone, MapPin } from "lucide-react";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Logo } from "./logo";

export function Footer() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;
    
    // Okul koordinatları
    const schoolLat = 40.751354;
    const schoolLng = 30.4000395;

    // Harita oluştur
    mapInstance.current = L.map(mapRef.current).setView([schoolLat, schoolLng], 15);

    // OpenStreetMap tile layer
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(mapInstance.current);

    // Marker ekle
    L.marker([schoolLat, schoolLng])
      .addTo(mapInstance.current)
      .bindPopup(
        "<b>Figen Sakallıoğlu Anadolu Lisesi</b><br/>Bağlar, 54200 Erenler/Sakarya"
      )
      .openPopup();

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  return (
    <footer className="bg-gradient-to-r from-white/95 via-pink-50/95 to-cyan-50/95 dark:from-slate-950/95 dark:via-pink-950/95 dark:to-cyan-950/95 border-t border-pink-200/40 dark:border-pink-400/20 mt-12">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-12">
        {/* Logo Section */}
        <div className="flex items-center justify-center gap-6 mb-10">
          <Logo size="lg" />
          <div>
            <h2 className="text-4xl font-serif font-bold bg-gradient-to-r from-pink-600 via-magenta-600 to-cyan-600 dark:from-pink-400 dark:via-magenta-400 dark:to-cyan-400 bg-clip-text text-transparent">FSAL Sanat</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">Galerisi</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Contact Information */}
          <div className="space-y-5">
            <h3 className="text-2xl font-serif font-bold bg-gradient-to-r from-pink-600 via-magenta-600 to-cyan-600 dark:from-pink-400 dark:via-magenta-400 dark:to-cyan-400 bg-clip-text text-transparent">İletişim</h3>
            
            <div className="space-y-4">
              {/* School Address with Map */}
              <div>
                <a
                  href="https://www.google.com/maps/search/Figen+Sakallıoğlu+Anadolu+Lisesi,+Bağlar,+54200+Erenler/Sakarya"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3 hover:opacity-70 transition-opacity cursor-pointer group"
                >
                  <MapPin className="w-5 h-5 mt-0.5 flex-shrink-0 text-pink-600 dark:text-pink-400 group-hover:text-cyan-600 dark:group-hover:text-cyan-400" />
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">Figen Sakallıoğlu Anadolu Lisesi</p>
                    <p className="text-sm text-gray-700 dark:text-gray-100">Bağlar, 54200 Erenler/Sakarya</p>
                  </div>
                </a>
              </div>

              {/* Email with Label */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-pink-600 dark:text-pink-400 mb-1.5">Yapımcı:</p>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 flex-shrink-0 text-blue-600 dark:text-blue-400" />
                  <a
                    href="mailto:alberayazilim@gmail.com"
                    className="text-gray-700 dark:text-gray-200 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
                  >
                    alberayazilim@gmail.com
                  </a>
                </div>
              </div>

              {/* Phone with Label */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 mb-1.5">Okul:</p>
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 flex-shrink-0 text-blue-600 dark:text-blue-400" />
                  <a
                    href="tel:(0264)2414509"
                    className="text-gray-700 dark:text-gray-200 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
                  >
                    (0264) 241 45 09
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Maps Section */}
          <div className="space-y-4">
            <h3 className="text-2xl font-serif font-bold text-gray-900 dark:text-white">Konum</h3>
            
            {/* Google Maps Button */}
            <a
              href="https://www.google.com/maps/dir//Ba%C4%9Flar,+54200+Erenler%2FSakarya/@40.7513247,30.3176386,12z/data=!4m8!4m7!1m0!1m5!1m1!1s0x14ccb31abeefdf73:0xe0b4e3bfe48c89aa!2m2!1d30.4000395!2d40.751354?entry=ttu&g_ep=EgoyMDI1MTEyMy4xIKXMDSoASAFQAw%3D%3D"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 via-magenta-500 to-cyan-500 hover:from-pink-600 hover:via-magenta-600 hover:to-cyan-600 text-white font-semibold py-2.5 px-5 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg text-sm"
            >
              <MapPin className="w-4 h-4" />
              Google Maps'te Aç
            </a>

            {/* Live OpenStreetMap */}
            <div className="rounded-lg overflow-hidden shadow-md border border-pink-200/40 dark:border-pink-400/20 h-48">
              <div ref={mapRef} className="w-full h-full"></div>
            </div>
          </div>
        </div>

        {/* Bottom divider and copyright */}
        <div className="border-t border-pink-200/40 dark:border-pink-400/20 mt-6 pt-5">
          <p className="text-center text-gray-600 dark:text-gray-400 text-xs">
            © {new Date().getFullYear()} FSAL Sanat Galerisi. Tüm hakları saklıdır.
          </p>
        </div>
      </div>
    </footer>
  );
}
