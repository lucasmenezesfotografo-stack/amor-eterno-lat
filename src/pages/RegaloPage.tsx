import { parseISO, format } from "date-fns";
import { es, enUS, ptBR, it as itLocale, pl as plLocale } from "date-fns/locale";
import { motion } from "framer-motion";
import { Heart, Download, Loader2, Calendar, Youtube, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import RelationshipCounter from "@/components/RelationshipCounter";
import LoveLetter from "@/components/LoveLetter";
import YouTubeMusicPlayer from "@/components/YouTubeMusicPlayer";
import MusicActivationOverlay from "@/components/MusicActivationOverlay";
import ShareButtons from "@/components/ShareButtons";
import MemoryGallery from "@/components/MemoryGallery";
import { QRCodeSVG } from "qrcode.react";
import { useRef, useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/original-client";
import { romanticTracks } from "@/components/SoundtrackSelector";
import { cn } from "@/lib/utils";
import { useLanguage, FooterLanguageToggle, LanguageProvider } from "@/hooks/use-language";
import { ISADORA_GIFT_SLUG, localizeIsadoraGift, giftInvitation } from "@/lib/isadora-gift";
import memoryLinkLogo from "@/assets/memory-link-logo.png";

interface Memory {
  imageUrl: string;
  caption: string;
  title?: string;
}

interface GiftPageData {
  id: string;
  slug: string;
  your_name: string;
  partner_name: string;
  start_date: string;
  cover_photo_url: string | null;
  cover_photo_position?: string | null;
  love_letter: string | null;
  soundtrack_name: string | null;
  soundtrack_url: string | null;
  youtube_video_id: string | null;
  spotify_link: string | null;
  names_position?: "top" | "center" | "bottom";
  memories?: Memory[] | null;
}

const readPhotoPosition = (url: string | null | undefined) => {
  const match = url?.match(/#photo-position=(\d{1,3})$/);
  const position = match ? Number(match[1]) : 30;
  return Math.min(100, Math.max(0, position));
};

import demoCoupleImage from "@/assets/demo-couple.jpg";

// Demo data for /regalo/demo route
const demoData: GiftPageData = {
  id: "demo",
  slug: "demo",
  your_name: "María",
  partner_name: "Juan",
  start_date: "2022-02-14",
  cover_photo_url: demoCoupleImage,
  cover_photo_position: "center 30%",
  soundtrack_name: "Perfect",
  soundtrack_url: null,
  youtube_video_id: "2Vv-BfVoq4g",
  spotify_link: null,
  love_letter: `Mi amor Juan,

Desde el día 14 de febrero de 2022, mi vida cobró un nuevo significado. Cada momento a tu lado es un regalo que guardo en el corazón.

Tú me haces querer ser una mejor persona cada día, y contigo descubrí el verdadero significado del amor.

Gracias por elegir construir esta historia conmigo. Prometo seguir amándote con la misma intensidad de siempre.

Con todo mi amor,
María`,
  memories: [{
    imageUrl: "https://images.unsplash.com/photo-1529634806980-85c3dd6d34ac?w=600&auto=format&fit=crop",
    caption: "Nuestro primer viaje juntos ✨"
  }, {
    imageUrl: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=600&auto=format&fit=crop",
    caption: "El día que dijimos sí"
  }]
};

const GiftPageContent = () => {
  const { t, language } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qrRef = useRef<HTMLDivElement>(null);
  const [originalPageData, setPageData] = useState<GiftPageData | null>(null);
  const pageData = originalPageData ? localizeIsadoraGift(originalPageData, language) : null;
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [musicActivated, setMusicActivated] = useState(false);
  const [showMusicOverlay, setShowMusicOverlay] = useState(false);

  const localeMap = { es, en: enUS, pt: ptBR, it: itLocale, pl: plLocale } as const;
  const dateLocale = localeMap[language] || es;
  const songLabel = language === 'en' ? "Our Song" : language === 'pt' ? "Nossa Música" : language === 'it' ? "La Nostra Canzone" : language === 'pl' ? "Nasza piosenka" : "Nuestra Canción";
  const shareDesc = language === 'en' ? "Check out our love page ❤️" : language === 'pt' ? "Veja nossa página de amor ❤️" : language === 'it' ? "Guarda la nostra pagina d'amore ❤️" : language === 'pl' ? "Zobacz naszą stronę miłości ❤️" : "Mira nuestra página de amor ❤️";
  const regaloUrl = pageData ? `https://memoryl.ink/regalo/${encodeURIComponent(pageData.slug)}` : "";

  useEffect(() => {
    const fetchGiftPage = async () => {
      // If demo route, use demo data
      if (id === "demo") {
        setPageData(demoData);
        setIsLoading(false);
        return;
      }
      if (!id) {
        setNotFound(true);
        setIsLoading(false);
        return;
      }
      try {
        const { data, error } = await supabase.from("gift_pages").select("id, slug, your_name, partner_name, start_date, cover_photo_url, love_letter, soundtrack_name, soundtrack_url, youtube_video_id, spotify_link, names_position, memories, is_active, created_at, expires_at").eq("slug", id).maybeSingle();
        if (error) throw error;
        if (!data) {
          setNotFound(true);
        } else {
          const parsedData: GiftPageData = {
            ...data,
            names_position: (data.names_position as "top" | "center" | "bottom") || "center",
            memories: data.memories ? data.memories as unknown as Memory[] : null
          };
          setPageData(parsedData);
        }
      } catch (error) {
        console.error("Error fetching gift page:", error);
        setNotFound(true);
      } finally {
        setIsLoading(false);
      }
    };
    fetchGiftPage();
  }, [id]);

  // Show music overlay when page loads and has YouTube video
  useEffect(() => {
    if (pageData?.youtube_video_id && !musicActivated) {
      const timer = setTimeout(() => {
        setShowMusicOverlay(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [originalPageData, musicActivated]);

  const handleMusicActivate = useCallback(() => {
    setMusicActivated(true);
    setShowMusicOverlay(false);
  }, []);

  const handleDownloadQR = () => {
    if (!qrRef.current || !pageData) return;
    const svg = qrRef.current.querySelector("svg");
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();
    img.onload = () => {
      canvas.width = 400;
      canvas.height = 400;
      if (ctx) {
        ctx.fillStyle = "#1a1a1a";
        ctx.beginPath();
        ctx.roundRect(0, 0, 400, 400, 20);
        ctx.fill();
        ctx.drawImage(img, 50, 50, 300, 300);
        ctx.fillStyle = "#e11d48";
        ctx.font = "bold 18px 'Inter', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${pageData.your_name} ❤ ${pageData.partner_name}`, 200, 385);
      }
      const pngUrl = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.href = pngUrl;
      downloadLink.download = `forever-love-${pageData.your_name}-${pageData.partner_name}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    };
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };

  // Loading state
  if (isLoading) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">{t('regalo.loading')}</p>
        </div>
      </main>
    );
  }

  // Not found state
  if (notFound || !pageData) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <Heart className="w-16 h-16 text-muted-foreground mx-auto mb-6" />
          <h1 className="text-2xl font-semibold mb-2">{t('regalo.notfound.title')}</h1>
          <p className="text-muted-foreground mb-6">
            {t('regalo.notfound.desc')}
          </p>
          <Button onClick={() => navigate("/crear")}>
            {t('regalo.notfound.cta')}
          </Button>
        </div>
      </main>
    );
  }

  const defaultCoverPhoto = "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=1200&auto=format&fit=crop";

  // Find track info from romanticTracks if available
  const currentTrack = romanticTracks.find(t => t.youtubeVideoId === pageData.youtube_video_id) || romanticTracks.find(t => t.name === pageData.soundtrack_name);

  // Get album cover from YouTube thumbnail if no track found
  const albumCover = currentTrack?.albumCover || (pageData.youtube_video_id ? `https://i.ytimg.com/vi/${pageData.youtube_video_id}/hqdefault.jpg` : undefined);

  // Format date according to language
  const formatDateString = (dateStr: string) => {
    const date = parseISO(dateStr);
    const fmt = language === 'en' ? "MMMM d, yyyy"
      : (language === 'it' || language === 'pl') ? "d MMMM yyyy"
      : "d 'de' MMMM 'de' yyyy";
    return format(date, fmt, { locale: dateLocale });
  };

  return (
    <main className="min-h-screen bg-background">
      {/* YouTube Music Player — handles its own activation overlay (iOS compatible) */}
      {pageData.youtube_video_id && (
        <YouTubeMusicPlayer
          videoId={pageData.youtube_video_id}
          trackName={currentTrack?.name || pageData.soundtrack_name || songLabel}
          artistName={currentTrack?.artist}
          albumCover={albumCover}
        />
      )}

      {/* Hero Section with Cover Photo */}
      <section className="relative min-h-[85vh] sm:min-h-screen flex overflow-hidden">
        {/* Cover Photo */}
        <div className="absolute inset-0">
          <img
            src={pageData.cover_photo_url || defaultCoverPhoto}
            alt="Cover"
            className="w-full h-full object-cover"
            style={{
              objectPosition: "center center",
              transform: `translateY(${(50 - readPhotoPosition(pageData.cover_photo_url)) * 0.18}%) scale(1.18)`,
            }}
          />
          {/* Overlay - lighter for better visibility */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/30 to-background" />
        </div>

        {/* Content - position based on names_position */}
        <div className={cn(
          "relative z-10 flex flex-col w-full px-4 py-16 sm:py-20",
          pageData.names_position === "top" ? "justify-start pt-24 sm:pt-32" :
          pageData.names_position === "bottom" ? "justify-end pb-24 sm:pb-32" :
          "justify-center items-center"
        )}>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className={cn(
              "text-center",
              pageData.names_position === "top" || pageData.names_position === "bottom" ? "self-center" : ""
            )}
          >
            {/* Heart */}
            <motion.div
              className="mb-6 sm:mb-8"
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
            </motion.div>

            {/* Names - Elegant Font */}
            <div className="flex flex-row items-center justify-center gap-4 sm:gap-6 mb-4 sm:mb-6">
              <motion.h1
                className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-semibold text-white drop-shadow-lg"
                style={{ textShadow: "0 4px 20px rgba(0,0,0,0.5)" }}
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
              >
                {pageData.your_name}
              </motion.h1>

              <span className="text-primary text-3xl sm:text-4xl md:text-5xl font-romantic drop-shadow-lg">&</span>

              <motion.h1
                className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-semibold text-white drop-shadow-lg"
                style={{ textShadow: "0 4px 20px rgba(0,0,0,0.5)" }}
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
              >
                {pageData.partner_name}
              </motion.h1>
            </div>

            {/* Date Badge */}
            <motion.div
              className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2 sm:py-3 rounded-full bg-black/50 backdrop-blur-xl border border-white/20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.5 }}
            >
              <Calendar className="w-4 h-4 text-primary" />
              <span className="text-sm sm:text-base text-white/80">{t('regalo.together.since')}</span>
              <span className="text-sm sm:text-base font-semibold text-white">
                {formatDateString(pageData.start_date)}
              </span>
            </motion.div>
            
            {/* Music indicator */}
            {pageData.soundtrack_name && (
              <motion.div
                className="mt-4 inline-flex items-center gap-2 text-sm text-white/70"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
              >
                <Youtube className="w-4 h-4" />
                <span>♪ {pageData.soundtrack_name}</span>
              </motion.div>
            )}
          </motion.div>
        </div>
        
        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <div className="w-5 h-8 sm:w-6 sm:h-10 border-2 border-white/30 rounded-full flex justify-center">
            <div className="w-1 h-2 sm:w-1.5 sm:h-3 bg-white/50 rounded-full mt-1.5 sm:mt-2" />
          </div>
        </motion.div>
      </section>

      {/* Counter Section */}
      <section className="py-16 sm:py-24 px-4 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/5 to-background" />
        <div className="container mx-auto relative z-10">
          <motion.div
            className="text-center mb-8 sm:mb-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2 sm:mb-3">
              {t('regalo.time.title')}
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base">{t('regalo.time.subtitle')}</p>
          </motion.div>

          <RelationshipCounter startDate={pageData.start_date} />
        </div>
      </section>

      {/* Love Letter */}
      {pageData.love_letter && (
        <section className="py-16 sm:py-24 px-4">
          <div className="container mx-auto max-w-2xl">
            <motion.div
              className="text-center mb-8 sm:mb-12"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2 sm:mb-3">
                {t('regalo.letter.title')}
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base">{t('regalo.letter.subtitle')}</p>
            </motion.div>

            <LoveLetter content={pageData.love_letter} author={pageData.your_name} />
          </div>
        </section>
      )}

      {/* Memories Gallery */}
      {pageData.memories && pageData.memories.length > 0 && (
        <section className="py-16 sm:py-24 px-4">
          <div className="container mx-auto max-w-2xl">
            <MemoryGallery memories={pageData.memories} designStyle="classic" />
          </div>
        </section>
      )}

      {/* QR Code Download Section */}
      {pageData.slug === ISADORA_GIFT_SLUG && (
        <section className="px-4 pb-12 sm:pb-16" aria-label={giftInvitation[language].title}>
          <div className="relative mx-auto max-w-3xl overflow-hidden rounded-[1.75rem] border border-paper-warm bg-paper text-[hsl(var(--text-primary))] shadow-elevated">
            <div className="flex items-center justify-between gap-4 border-b border-romantic-blush/20 px-6 py-4 sm:px-10 sm:py-5">
              <div className="flex items-center gap-2.5">
                <img src={memoryLinkLogo} alt="" className="h-8 w-8 object-contain" />
                <span className="text-xs font-semibold tracking-[0.16em]">MEMORY LINK</span>
              </div>
              <span className="text-[10px] tracking-[0.1em] text-[hsl(var(--text-secondary))] sm:text-xs">memoryl.ink</span>
            </div>
            <div className="grid md:grid-cols-[1.1fr_1fr]">
              <div className="order-2 flex flex-col justify-center px-6 pb-8 pt-2 sm:px-10 sm:pb-10 md:order-1 md:py-12 md:pr-4">
                <div className="mb-5 h-px w-10 bg-romantic-rose/60" aria-hidden="true" />
                <h2 className="max-w-sm font-display text-[2.35rem] font-medium leading-[1.08] tracking-[-0.025em] sm:text-[2.75rem]">{giftInvitation[language].title}</h2>
                <p className="mb-7 mt-4 max-w-sm text-sm leading-relaxed text-[hsl(var(--text-secondary))]">{giftInvitation[language].description}</p>
                <Button asChild size="lg" className="group h-auto min-h-12 w-full justify-between gap-4 whitespace-normal rounded-xl bg-romantic-rose px-5 py-3.5 text-left text-paper shadow-none hover:scale-100 hover:bg-romantic-rose/90 sm:w-fit sm:min-w-56">
                  <Link to="/crear">
                    {giftInvitation[language].action}
                    <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
              <div className="relative order-1 flex min-h-[235px] items-center justify-center overflow-hidden px-6 py-7 sm:min-h-[270px] md:order-2 md:min-h-[380px] md:px-8" aria-hidden="true">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--romantic-soft))_0%,transparent_72%)]" />
                <div className="absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full border border-romantic-blush/20 sm:h-60 sm:w-60" />
                {pageData.memories?.[0]?.imageUrl && (
                  <div className="absolute left-[calc(50%-100px)] top-[calc(50%-80px)] w-32 -rotate-[12deg] border border-romantic-blush/15 bg-paper-warm p-2 pb-6 shadow-elevated sm:left-[calc(50%-110px)] sm:w-40 md:left-5 md:top-[calc(50%-110px)]">
                    <img src={pageData.memories[0].imageUrl} alt="" className="aspect-[4/5] w-full object-cover object-[center_30%]" loading="lazy" />
                  </div>
                )}
                <div className="relative ml-12 w-36 rotate-[7deg] border border-romantic-blush/15 bg-paper p-2.5 shadow-elevated sm:w-44 md:ml-8 md:w-48 md:p-3">
                  <img src={pageData.cover_photo_url || defaultCoverPhoto} alt="" className="aspect-[4/5] w-full object-cover object-[center_30%]" loading="lazy" />
                  <p className="pb-1 pt-3 text-center font-display text-lg italic leading-tight text-[hsl(var(--text-primary))] sm:text-xl">{pageData.your_name} <span className="text-romantic-rose">&</span> {pageData.partner_name}</p>
                  <div className="mx-auto mb-2 mt-1 h-px w-6 bg-romantic-blush/50" />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="py-16 sm:py-24 px-4 border-t border-border">
        <div className="container mx-auto max-w-md text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-xl sm:text-2xl font-semibold mb-2">
              {t('regalo.qr.title')}
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base mb-6 sm:mb-8">
              {t('regalo.qr.subtitle')}
            </p>

            <div
              ref={qrRef}
              className="w-40 h-40 sm:w-48 sm:h-48 mx-auto bg-card border border-border rounded-2xl flex items-center justify-center mb-4 sm:mb-6 p-3 sm:p-4"
            >
              <QRCodeSVG value={regaloUrl} size={140} level="H" fgColor="#e11d48" bgColor="transparent" />
            </div>

            <Button variant="default" size="lg" onClick={handleDownloadQR} className="mb-6 w-full sm:w-auto">
              <Download className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-sm sm:text-base">{t('regalo.qr.download')}</span>
            </Button>

            {/* Share Buttons */}
            <ShareButtons
              url={regaloUrl}
              title={`${pageData.your_name} & ${pageData.partner_name} - Memory Link`}
              description={shareDesc}
            />
          </motion.div>
        </div>
      </section>

      {/* Footer with subtle language toggle */}
      <footer className="py-6 sm:py-8 px-4 border-t border-border">
        <div className="container mx-auto text-center space-y-4">
          <p className="text-xs sm:text-sm text-muted-foreground flex items-center justify-center gap-2">
            {t('regalo.footer')} <Heart className="w-3 h-3 sm:w-4 sm:h-4 text-primary fill-primary" /> Memory Link
          </p>
          {/* Subtle language toggle */}
          <FooterLanguageToggle />
        </div>
      </footer>
    </main>
  );
};

const RegaloPage = () => {
  const { id } = useParams<{ id: string }>();
  // Only this showcase gift prioritizes IP language over a previously saved choice.
  return id === ISADORA_GIFT_SLUG ? (
    <LanguageProvider preferCountry>
      <GiftPageContent />
    </LanguageProvider>
  ) : <GiftPageContent />;
};

export default RegaloPage;
