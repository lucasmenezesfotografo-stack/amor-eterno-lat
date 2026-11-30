import { supabase as cloudSupabase } from "@/integrations/supabase/client";
import { regionalPriceLabel } from "@/lib/regional-pricing";
import { StripePaymentModal } from "@/components/StripePaymentModal";
import { UsdtPaymentModal } from "@/components/UsdtPaymentModal";
import { compressImage } from "@/lib/image-compression";
import { useState, useRef, useMemo, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Heart, ArrowLeft, ArrowRight, Upload, Music, FileText, QrCode, Check, Download, AlertCircle, Sparkles, Loader2, ImagePlus, X, CreditCard, MoveVertical, Camera, Gift, Ticket, Shield } from "lucide-react";
import MemoryUploader, { Memory } from "@/components/MemoryUploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { QRCodeSVG } from "qrcode.react";
import { cn } from "@/lib/utils";
import SpotifyEmbed from "@/components/SpotifyEmbed";
import SoundtrackSelector, { romanticTracks, extractYoutubeVideoId, isValidYoutubeUrl } from "@/components/SoundtrackSelector";
import DatePickerWithYearMonth from "@/components/DatePickerWithYearMonth";
import PersonalizedCard from "@/components/PersonalizedCard";
import QuickRegister from "@/components/QuickRegister";
import { format } from "date-fns";
import { es, enUS, ptBR, it, pl } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/original-client";
import type { User, Session } from "@supabase/supabase-js";
import { useLanguage, LanguageToggle } from "@/hooks/use-language";

// Validate Spotify URL
const validateSpotifyUrl = (url: string): { isValid: boolean; type?: string; id?: string } => {
  if (!url || url.trim() === "") return { isValid: false };
  const patterns = [
    /spotify\.com\/(track|album|playlist)\/([a-zA-Z0-9]+)/,
    /spotify\.com\/embed\/(track|album|playlist)\/([a-zA-Z0-9]+)/,
    /spotify:(track|album|playlist):([a-zA-Z0-9]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return { isValid: true, type: match[1], id: match[2] };
  }
  return { isValid: false };
};

// Generate unique slug
const generateSlug = (person1: string, person2: string) => {
  const names = `${person1}-${person2}`.toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-");
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 6);
  return `${names}-${timestamp}-${random}`;
};

const readPhotoPosition = (url: string | null | undefined) => {
  const match = url?.match(/#photo-position=(\d{1,3})$/);
  const position = match ? Number(match[1]) : 30;
  return Math.min(100, Math.max(0, position));
};

const withPhotoPosition = (url: string, position: number) => {
  const cleanUrl = url.replace(/#photo-position=\d{1,3}$/, "");
  return `${cleanUrl}#photo-position=${Math.round(position)}`;
};

const CrearPage = () => {
  const { t, language, country } = useLanguage();
  const dateLocale = language === 'en' ? enUS : language === 'pl' ? pl : es;
  
  const steps = [
    { id: 1, title: t('crear.step1.title'), icon: Heart, description: t('crear.step1.desc') },
    { id: 2, title: t('crear.step2.title'), icon: Upload, description: t('crear.step2.desc') },
    { id: 3, title: t('crear.step3.title'), icon: FileText, description: t('crear.step3.desc') },
  ];
  
  const [paymentAmount, setPaymentAmount] = useState<number>(300);
  const [paymentCurrency, setPaymentCurrency] = useState<string>("usd");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const giftPageIdFromUrl = searchParams.get("gift_page_id");
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  
 const [currentStep, setCurrentStep] = useState(1);


  const [formData, setFormData] = useState({
    person1: "",
    person2: "",
    startDate: undefined as Date | undefined,
    photoUrl: "",
    photoFile: null as File | null,
    photoPosition: 30,
    selectedSong: null as number | null,
    spotifyUrl: "",
    loveLetter: "",
    selectedSoundtrack: null as string | null,
    soundtrackName: null as string | null,
    soundtrackArtist: null as string | null,
    youtubeVideoId: null as string | null,
    soundtrackAlbumCover: null as string | null,
    customYoutubeUrl: "",
    namesPosition: "center" as "top" | "center" | "bottom",
    memories: [] as Memory[],
  });
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSlug, setSavedSlug] = useState<string | null>(null);
  const [savedGiftPageId, setSavedGiftPageId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [qrGenerated, setQrGenerated] = useState(false);
  const [isGeneratingLetter, setIsGeneratingLetter] = useState(false);
  const [generatedText, setGeneratedText] = useState("");
  const [isRestoring, setIsRestoring] = useState(!!giftPageIdFromUrl);

  const qrRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
  // Payment and activation states
  const [showPaymentOptions, setShowPaymentOptions] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [usdtModalOpen, setUsdtModalOpen] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
 
  
  const [activationCode, setActivationCode] = useState("");
  const [isValidatingCode, setIsValidatingCode] = useState(false);
  const [isRedirectingToPayment, setIsRedirectingToPayment] = useState(false);

  // Check authentication status
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setIsCheckingAuth(false);
        
        // Pre-fill person1 with user's name if available
        if (session?.user?.user_metadata?.display_name && !formData.person1) {
          setFormData(prev => ({
            ...prev,
            person1: session.user.user_metadata.display_name,
          }));
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsCheckingAuth(false);
      
      if (session?.user?.user_metadata?.display_name && !formData.person1) {
        setFormData(prev => ({
          ...prev,
          person1: session.user.user_metadata.display_name,
        }));
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Check for cancelled payment
  useEffect(() => {
    if (searchParams.get("cancelled") === "true") {
      toast({
        title: t('toast.payment.cancelled'),
        description: t('toast.payment.cancelled.desc'),
        variant: "destructive",
      });
    }
  }, [searchParams, toast]);

 useEffect(() => {
  if (!giftPageIdFromUrl) {
    setIsRestoring(false);
    return;
  }

  const restorePaidPage = async () => {
    try {
      // 1️⃣ verifica se a página está ativa
      const { data: subscription } = await supabase
        .from("gift_page_subscriptions")
        .select("status")
        .eq("gift_page_id", giftPageIdFromUrl)
        .eq("status", "active")
        .maybeSingle();

      if (!subscription) {
        setIsRestoring(false);
        return;
      }

      // 2️⃣ busca a gift page REAL
      const { data: giftPage, error } = await supabase
        .from("gift_pages")
        .select("id, slug, your_name, partner_name, start_date, cover_photo_url, love_letter, soundtrack_name, soundtrack_url, youtube_video_id, spotify_link, names_position, memories, is_active")
        .eq("id", giftPageIdFromUrl)
        .single();

      if (error || !giftPage) {
        setIsRestoring(false);
        return;
      }

      // 3️⃣ restaura estado completo
      setFormData({
        person1: giftPage.your_name || "",
        person2: giftPage.partner_name || "",
        startDate: giftPage.start_date
          ? new Date(giftPage.start_date)
          : undefined,
        photoUrl: giftPage.cover_photo_url || "",
        photoFile: null,
        photoPosition: readPhotoPosition(giftPage.cover_photo_url),
        selectedSong: null,
        spotifyUrl: giftPage.spotify_link || "",
        loveLetter: giftPage.love_letter || "",
        selectedSoundtrack: null,
        soundtrackName: giftPage.soundtrack_name || null,
        soundtrackArtist: null,
        youtubeVideoId: giftPage.youtube_video_id || null,
        soundtrackAlbumCover: null,
        customYoutubeUrl: "",
        namesPosition: (giftPage.names_position as "top" | "center" | "bottom") || "center",
        memories: (Array.isArray(giftPage.memories) ? giftPage.memories : []) as unknown as Memory[],
      });

      setSavedGiftPageId(giftPage.id);
      setSavedSlug(giftPage.slug);
      setQrGenerated(true);
      setShowPaymentOptions(false);
      setCurrentStep(3);

      toast({
        title: "¡Pago exitoso!",
        description: "Tu página está activa 💖",
      });

    } catch (err) {
      console.error("Error restoring paid page:", err);
    } finally {
      // 🔴 ESSA LINHA É O QUE ESTAVA FALTANDO
      setIsRestoring(false);
    }
  };

  restorePaidPage();
}, [giftPageIdFromUrl]);



  const spotifyValidation = useMemo(() => validateSpotifyUrl(formData.spotifyUrl), [formData.spotifyUrl]);

  const regaloUrl = savedSlug ? `https://memoryl.ink/regalo/${encodeURIComponent(savedSlug)}` : "";

  const handleAuthSuccess = () => {
    // User just registered, auth state change will update the user
  };

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Save gift page to database (without activating it)
  const saveGiftPage = async (): Promise<{ id: string; slug: string } | null> => {
  // 🔒 SE JÁ EXISTE, NÃO CRIA DE NOVO
  if (savedGiftPageId && savedSlug) {
    return { id: savedGiftPageId, slug: savedSlug };
  }

  if (!formData.person1 || !formData.person2 || !formData.startDate) {
    toast({
      title: "Campos incompletos",
      description: "Por favor completa los nombres y la fecha.",
      variant: "destructive",
    });
    return null;
  }

  const slug = generateSlug(formData.person1, formData.person2);

  let finalYoutubeVideoId = formData.youtubeVideoId;
  if (formData.customYoutubeUrl && isValidYoutubeUrl(formData.customYoutubeUrl)) {
    finalYoutubeVideoId = extractYoutubeVideoId(formData.customYoutubeUrl);
  }

  const selectedTrack = formData.selectedSoundtrack
    ? romanticTracks.find(t => t.id === formData.selectedSoundtrack)
    : null;

  const { data, error } = await supabase
    .from("gift_pages")
    .insert({
      slug,
      your_name: formData.person1,
      partner_name: formData.person2,
      start_date: format(formData.startDate, "yyyy-MM-dd"),
      cover_photo_url: formData.photoUrl
        ? withPhotoPosition(formData.photoUrl, formData.photoPosition)
        : null,
      love_letter: formData.loveLetter || null,
      soundtrack_name: formData.soundtrackName || selectedTrack?.name || null,
      youtube_video_id: finalYoutubeVideoId || null,
      spotify_link: formData.spotifyUrl || null,
      user_id: user?.id || null,
      names_position: formData.namesPosition,
      memories: formData.memories.length > 0
        ? JSON.parse(JSON.stringify(formData.memories))
        : null,
      is_active: false,
    })
    .select("id, slug")
    .single();

  if (error) throw error;

  // 🔒 GUARDA NO ESTADO
  setSavedGiftPageId(data.id);
  setSavedSlug(data.slug);

  return data;
};

  // Handle payment with Stripe
  
  const handlePayment = async () => {
    setIsSaving(true);

    try {
      // 1. Save the gift page first
      const giftPage = await saveGiftPage();
      if (!giftPage) return;

      // Venezuela pays in USDT (BEP20) instead of card.
      if ((country || '').toUpperCase() === 'VE') {
        setUsdtModalOpen(true);
        return;
      }

      // 2. Call edge function with optional promotion code
      // Regional Stripe prices live in the Lovable Cloud function (same Stripe account).
      const { data, error } = await cloudSupabase.functions.invoke(
        'create-payment-intent',
        {
          body: {
            giftPageId: giftPage.id,
            slug: giftPage.slug,
            email: user?.email,
            country: country || undefined,
            language,
          },
        }
      );

      if (error) throw error;

      // 3. Store payment data
      setClientSecret(data.clientSecret);
      setPaymentAmount(data.amount);
      setPaymentCurrency(data.currency || "usd");
      setPaymentModalOpen(true);
      

      // 4. Open premium modal
      setPaymentModalOpen(true);

    } catch (err) {
      console.error("Payment error:", err);
      toast({
        title: "Error",
        description: "No se pudo iniciar el pago. Intenta de nuevo.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

 



  // Handle activation code validation
  const handleActivationCode = async () => {
    if (!activationCode.trim()) {
      toast({
        title: "Código vacío",
        description: "Por favor ingresa un código de activación.",
        variant: "destructive",
      });
      return;
    }

    setIsValidatingCode(true);
    setIsSaving(true);

    try {
      // First save the gift page if not already saved
      let giftPageId = savedGiftPageId;
      let slug = savedSlug;
      
      if (!giftPageId) {
        const giftPage = await saveGiftPage();
        if (!giftPage) {
          setIsValidatingCode(false);
          return;
        }
        giftPageId = giftPage.id;
        slug = giftPage.slug;
        setSavedGiftPageId(giftPage.id);
        setSavedSlug(giftPage.slug);
      }

      // Validate the activation code
      const { data, error } = await supabase.functions.invoke("validate-activation-code", {
        body: { code: activationCode, giftPageId },
      });

      if (error) throw error;
      
      if (data?.valid) {
        setQrGenerated(true);
        setShowPaymentOptions(false);
        toast({
          title: "¡Código activado!",
          description: data.message || "Tu página está activa por 1 año.",
        });
      } else {
        toast({
          title: "Código inválido",
          description: data?.error || "El código no es válido.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error validating code:", error);
      toast({
        title: "Error",
        description: "No se pudo validar el código. Intenta de nuevo.",
        variant: "destructive",
      });
    } finally {
      setIsValidatingCode(false);
      setIsSaving(false);
    }
  };

  // Legacy handleGenerate - now shows payment options
  const handleGenerate = async () => {
    if (!formData.person1 || !formData.person2 || !formData.startDate) {
      toast({
        title: "Campos incompletos",
        description: "Por favor completa los nombres y la fecha.",
        variant: "destructive",
      });
      return;
    }
    
    setShowPaymentOptions(true);
  };

  // Handle photo upload
  const handlePhotoSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Error",
        description: "Por favor selecciona un archivo de imagen válido.",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "La imagen debe ser menor a 5MB.",
        variant: "destructive",
      });
      return;
    }

    setIsUploadingPhoto(true);

    try {
      // Compress the image before upload
      const compressed = await compressImage(file);
      const fileExt = compressed.name.split(".").pop() || "webp";
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = savedGiftPageId
        ? `uploads/${savedGiftPageId}/cover_${Date.now()}.${fileExt}`
        : `uploads/${fileName}`;

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from("gift-photos")
        .upload(filePath, compressed, {
          cacheControl: "3600",
          upsert: false,
        });

      if (error) throw error;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("gift-photos")
        .getPublicUrl(filePath);

      setFormData((prev) => ({
        ...prev,
        photoUrl: urlData.publicUrl,
        photoFile: file,
        photoPosition: 30,
      }));

      toast({
        title: "¡Foto subida!",
        description: "Tu foto de portada está lista.",
      });
    } catch (error) {
      console.error("Error uploading photo:", error);
      toast({
        title: "Error al subir",
        description: "No se pudo subir la foto. Intenta de nuevo.",
        variant: "destructive",
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  }, [toast]);

  const handleRemovePhoto = () => {
    setFormData((prev) => ({
      ...prev,
      photoUrl: "",
      photoFile: null,
      photoPosition: 30,
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDownloadQR = () => {
    if (!qrRef.current) return;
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
        ctx.fillText(`${formData.person1} ❤ ${formData.person2}`, 200, 385);
      }
      const pngUrl = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.href = pngUrl;
      downloadLink.download = `forever-love-${formData.person1}-${formData.person2}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    };

    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };

  const handleGenerateAILetter = () => {
    setIsGeneratingLetter(true);

    const localeMap = { es, en: enUS, pt: ptBR, it, pl } as const;
    const dateFmt = {
      es: "d 'de' MMMM 'de' yyyy",
      en: "MMMM d, yyyy",
      pt: "d 'de' MMMM 'de' yyyy",
      it: "d MMMM yyyy",
      pl: "d MMMM yyyy",
    } as const;
    const fallbackDate = {
      es: 'en que nos conocimos',
      en: 'we met',
      pt: 'em que nos conhecemos',
      it: 'in cui ci siamo conosciuti',
      pl: 'w którym się poznaliśmy',
    } as const;

    const lang = (language as 'es' | 'en' | 'pt' | 'it' | 'pl');
    const loc = localeMap[lang] || es;
    const formattedDate = formData.startDate
      ? format(formData.startDate, dateFmt[lang] || dateFmt.es, { locale: loc })
      : fallbackDate[lang] || fallbackDate.es;

    const templatesByLang: Record<'es' | 'en' | 'pt' | 'it' | 'pl', string[]> = {
      es: [
        `Mi amor ${formData.person2},\n\nDesde el día ${formattedDate}, mi vida cobró un nuevo significado.\n\nCada momento a tu lado es un regalo que guardo en el corazón. Me haces querer ser una mejor persona cada día, y contigo descubrí el verdadero significado del amor.\n\nGracias por elegir construir esta historia conmigo. Prometo seguir amándote con la misma intensidad de siempre.\n\nCon todo mi amor,\n${formData.person1}`,
        `${formData.person2}, mi gran amor,\n\nLas palabras parecen pequeñas para describir lo que siento por ti. Desde ${formattedDate}, cada día es una nueva aventura.\n\nEres mi paz en medio del caos, mi sonrisa en las mañanas difíciles, y mi certeza de que el amor verdadero existe.\n\nQue podamos construir mil memorias más juntos.\n\nTe amo infinitamente,\n${formData.person1}`,
      ],
      en: [
        `My love ${formData.person2},\n\nSince ${formattedDate}, my life took on a whole new meaning.\n\nEvery moment by your side is a gift I keep close to my heart. You make me want to be a better person every day, and with you I discovered the true meaning of love.\n\nThank you for choosing to build this story with me. I promise to keep loving you with the same intensity, always.\n\nWith all my love,\n${formData.person1}`,
        `${formData.person2}, my greatest love,\n\nWords feel too small to describe what I feel for you. Since ${formattedDate}, every day has been a new adventure.\n\nYou are my peace in the middle of the chaos, my smile on the hardest mornings, and my proof that true love exists.\n\nMay we build a thousand more memories together.\n\nI love you endlessly,\n${formData.person1}`,
      ],
      pt: [
        `Meu amor ${formData.person2},\n\nDesde o dia ${formattedDate}, a minha vida ganhou um novo significado.\n\nCada momento ao seu lado é um presente que guardo no coração. Você me faz querer ser uma pessoa melhor todos os dias, e com você descobri o verdadeiro significado do amor.\n\nObrigado(a) por escolher construir esta história comigo. Prometo continuar te amando com a mesma intensidade de sempre.\n\nCom todo o meu amor,\n${formData.person1}`,
        `${formData.person2}, meu grande amor,\n\nAs palavras parecem pequenas para descrever o que sinto por você. Desde ${formattedDate}, cada dia é uma nova aventura.\n\nVocê é a minha paz em meio ao caos, o meu sorriso nas manhãs difíceis, e a minha certeza de que o amor verdadeiro existe.\n\nQue possamos construir mil memórias a mais juntos.\n\nTe amo infinitamente,\n${formData.person1}`,
      ],
      it: [
        `Amore mio ${formData.person2},\n\nDal ${formattedDate}, la mia vita ha preso un nuovo significato.\n\nOgni momento al tuo fianco è un regalo che custodisco nel cuore. Mi fai voler essere una persona migliore ogni giorno, e con te ho scoperto il vero significato dell'amore.\n\nGrazie per aver scelto di costruire questa storia con me. Prometto di continuare ad amarti con la stessa intensità di sempre.\n\nCon tutto il mio amore,\n${formData.person1}`,
        `${formData.person2}, mio grande amore,\n\nLe parole sembrano piccole per descrivere ciò che provo per te. Dal ${formattedDate}, ogni giorno è una nuova avventura.\n\nSei la mia pace nel caos, il mio sorriso nelle mattine difficili, e la mia certezza che il vero amore esiste.\n\nChe possiamo costruire mille ricordi in più insieme.\n\nTi amo infinitamente,\n${formData.person1}`,
      ],
      pl: [
        `Moja miłości, ${formData.person2},\n\nOd ${formattedDate} moje życie nabrało nowego znaczenia.\n\nKażda chwila u Twojego boku to prezent, który noszę w sercu. Sprawiasz, że każdego dnia chcę być lepszym człowiekiem, a z Tobą odkryłem(-am) prawdziwe znaczenie miłości.\n\nDziękuję, że chcesz budować tę historię ze mną. Obiecuję kochać Cię zawsze z tą samą siłą.\n\nZ całą moją miłością,\n${formData.person1}`,
        `${formData.person2}, moja największa miłości,\n\nSłowa wydają się zbyt małe, by opisać, co do Ciebie czuję. Od ${formattedDate} każdy dzień jest nową przygodą.\n\nJesteś moim spokojem pośród chaosu, moim uśmiechem w trudne poranki i dowodem na to, że prawdziwa miłość istnieje.\n\nObyśmy stworzyli razem jeszcze tysiąc wspomnień.\n\nKocham Cię bez końca,\n${formData.person1}`,
      ],
    };

    const letterTemplates = templatesByLang[lang] || templatesByLang.es;
    const randomLetter = letterTemplates[Math.floor(Math.random() * letterTemplates.length)];

    // Simulate typing effect
    let index = 0;
    const interval = setInterval(() => {
      setGeneratedText(randomLetter.slice(0, index));
      index++;
      if (index > randomLetter.length) {
        clearInterval(interval);
        setFormData({ ...formData, loveLetter: randomLetter });
        setIsGeneratingLetter(false);
      }
    }, 20);
  };

  // Loading state
  if (isCheckingAuth) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </main>
    );
  }

  // 🔒 Bloqueia render até auth + restore terminar
if (isCheckingAuth || isRestoring) {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </main>
  );
}

  // Show registration if not authenticated
  
  if (!user) {
    return (
      <main className="min-h-screen bg-background">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
          <div className="container mx-auto px-4 h-16 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-primary fill-primary" />
              <span className="font-semibold">Memory Link</span>
            </Link>
          </div>
        </header>

        <section className="py-12 px-4">
          <QuickRegister onSuccess={handleAuthSuccess} />
        </section>
      </main>
    );
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                {t('crear.form.yourname')}
              </label>
              <Input
                placeholder={t('crear.form.yourname.placeholder')}
                value={formData.person1}
                onChange={(e) => setFormData({ ...formData, person1: e.target.value })}
                className="input-premium"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                {t('crear.form.partnername')}
              </label>
              <Input
                placeholder={t('crear.form.partnername.placeholder')}
                value={formData.person2}
                onChange={(e) => setFormData({ ...formData, person2: e.target.value })}
                className="input-premium"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-3">
                {t('crear.form.date')}
              </label>
              <DatePickerWithYearMonth
                date={formData.startDate}
                onDateChange={(date) => setFormData({ ...formData, startDate: date })}
                placeholder={t('crear.form.date.placeholder')}
                disabled={(date) => date > new Date()}
                fromYear={1970}
                toYear={new Date().getFullYear()}
              />
              
              {formData.startDate && (
                <motion.div
                  className="mt-4 p-4 rounded-xl bg-primary/10 border border-primary/20"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                      <Heart className="w-6 h-6 text-primary fill-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{t('crear.form.date.started')}</p>
                      <p className="text-lg font-semibold text-foreground">
                        {format(formData.startDate, language === 'pl' ? "d MMMM yyyy" : language === 'en' ? "MMMM d, yyyy" : "d 'de' MMMM, yyyy", { locale: dateLocale })}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-8">
            {/* Photo Upload */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-3">
                {t('crear.photo.title')}
              </label>
              
              {formData.photoUrl ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-4"
                >
                  <div className="rounded-xl bg-secondary/50 border border-border p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <MoveVertical className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium text-foreground">{t('crear.photo.framing')}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">{t('crear.photo.framing.desc')}</p>
                    <div
                      role="slider"
                      tabIndex={0}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={formData.photoPosition}
                      aria-label={t('crear.photo.framing')}
                      className="relative flex h-11 w-full touch-none cursor-pointer items-center select-none"
                      onPointerDown={(event) => {
                        event.currentTarget.setPointerCapture(event.pointerId);
                        const rect = event.currentTarget.getBoundingClientRect();
                        const position = Math.round(((event.clientX - rect.left) / rect.width) * 100);
                        setFormData((prev) => ({ ...prev, photoPosition: Math.min(100, Math.max(0, position)) }));
                      }}
                      onPointerMove={(event) => {
                        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                        const rect = event.currentTarget.getBoundingClientRect();
                        const position = Math.round(((event.clientX - rect.left) / rect.width) * 100);
                        setFormData((prev) => ({ ...prev, photoPosition: Math.min(100, Math.max(0, position)) }));
                      }}
                      onKeyDown={(event) => {
                        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                        event.preventDefault();
                        const position = event.key === "Home" ? 0
                          : event.key === "End" ? 100
                          : formData.photoPosition + (event.key === "ArrowRight" ? 1 : -1);
                        setFormData((prev) => ({ ...prev, photoPosition: Math.min(100, Math.max(0, position)) }));
                      }}
                    >
                      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                        <div className="h-full bg-primary" style={{ width: `${formData.photoPosition}%` }} />
                      </div>
                      <div
                        className="absolute h-7 w-7 -translate-x-1/2 rounded-full border-2 border-primary bg-background shadow-md"
                        style={{ left: `${formData.photoPosition}%` }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                      <span className="cursor-pointer" onClick={() => setFormData((prev) => ({ ...prev, photoPosition: 0 }))}>{t('crear.photo.framing.top')}</span>
                      <span className="cursor-pointer" onClick={() => setFormData((prev) => ({ ...prev, photoPosition: 50 }))}>{t('crear.photo.framing.center')}</span>
                      <span className="cursor-pointer" onClick={() => setFormData((prev) => ({ ...prev, photoPosition: 100 }))}>{t('crear.photo.framing.bottom')}</span>
                    </div>
                  </div>

                  <div className="relative mx-auto aspect-[9/16] w-full max-w-[260px] overflow-hidden rounded-2xl bg-secondary shadow-xl">
                    <img
                      src={formData.photoUrl}
                      alt={t('crear.photo.preview')}
                      className="w-full h-full object-cover"
                      style={{
                        objectPosition: "center center",
                        transform: `translateY(${(50 - formData.photoPosition) * 0.18}%) scale(1.18)`,
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/30 to-background" />

                    {/* Names Position Preview */}
                    <div className={cn(
                      "absolute inset-0 flex flex-col px-4 py-8",
                      formData.namesPosition === "top" ? "justify-start pt-12" :
                      formData.namesPosition === "bottom" ? "justify-end pb-12" :
                      "justify-center"
                    )}>
                      <div className="text-center">
                        <p className="text-lg font-display font-semibold text-white drop-shadow-lg">
                          {formData.person1 || (language === 'pl' ? "Ty" : language === 'en' ? "You" : "Tu")} & {formData.person2 || (language === 'pl' ? "Twoja miłość" : language === 'en' ? "Your love" : "Tu amor")}
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="text-center text-sm text-muted-foreground">{t('crear.photo.preview')}</p>

                  <div className="flex items-center justify-between gap-3 rounded-xl bg-secondary/50 border border-border p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-green-500 flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                      <span className="text-sm font-medium text-foreground">{t('crear.photo.uploaded')}</span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRemovePhoto}
                      className="bg-background/80 hover:bg-background"
                    >
                      <X className="w-4 h-4 mr-1" />
                      {t('crear.photo.change')}
                    </Button>
                  </div>
                </motion.div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer",
                    isUploadingPhoto
                      ? "border-primary/50 bg-primary/5"
                      : "border-border bg-secondary/30 hover:border-primary/50 hover:bg-secondary/50"
                  )}
                >
                  {isUploadingPhoto ? (
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="w-10 h-10 text-primary animate-spin" />
                      <p className="text-foreground font-medium">{t('crear.photo.uploading')}</p>
                    </div>
                  ) : (
                    <>
                      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center">
                        <ImagePlus className="w-8 h-8 text-primary" />
                      </div>
                      <p className="text-foreground font-medium mb-1">
                        {t('crear.photo.upload')}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {t('crear.photo.formats')}
                      </p>
                    </>
                  )}
                </div>
              )}
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="hidden"
              />

              {/* Names Position Selector */}
              {formData.photoUrl && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-4 rounded-xl bg-secondary/50 border border-border"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <MoveVertical className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-foreground">{t('crear.photo.position')}</span>
                  </div>
                  <div className="flex gap-2">
                    {[
                      { value: "top", label: t('crear.photo.position.top') },
                      { value: "center", label: t('crear.photo.position.center') },
                      { value: "bottom", label: t('crear.photo.position.bottom') },
                    ].map((position) => (
                      <button
                        key={position.value}
                        onClick={() => setFormData({ ...formData, namesPosition: position.value as "top" | "center" | "bottom" })}
                        className={cn(
                          "flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all",
                          formData.namesPosition === position.value
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary hover:bg-secondary/80 text-foreground"
                        )}
                      >
                        {position.label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>

            {/* Memories Section */}
            <div className="pt-6 border-t border-border">
              <MemoryUploader
                memories={formData.memories}
                onMemoriesChange={(memories) => setFormData({ ...formData, memories })}
                maxMemories={4}
              />
            </div>

            {/* Soundtrack Selection */}
            <div className="pt-6 border-t border-border">
              <SoundtrackSelector
                selectedTrack={formData.selectedSoundtrack}
                customYoutubeUrl={formData.customYoutubeUrl}
                onSelect={(trackId, trackData) => {
                  setFormData({ 
                    ...formData, 
                    selectedSoundtrack: trackId, 
                    soundtrackName: trackData?.name || null,
                    soundtrackArtist: trackData?.artist || null,
                    youtubeVideoId: trackData?.youtubeVideoId || null,
                    soundtrackAlbumCover: trackData?.albumCover || null,
                    spotifyUrl: "", 
                    selectedSong: null 
                  });
                }}
                onCustomUrlChange={(url) => {
                  setFormData({
                    ...formData,
                    customYoutubeUrl: url,
                  });
                }}
              />
            </div>

          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            {/* AI Generate Button */}
            <div className="flex justify-center mb-6">
              <Button
                variant="outline"
                onClick={handleGenerateAILetter}
                disabled={isGeneratingLetter || !formData.person1 || !formData.person2}
                className="gap-2"
              >
                {isGeneratingLetter ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t('crear.ai.generating')}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    {t('crear.ai.generate')}
                  </>
                )}
              </Button>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                {t('crear.letter.title')}
              </label>
              <Textarea
                placeholder={t('crear.letter.placeholder')}
                value={isGeneratingLetter ? generatedText : formData.loveLetter}
                onChange={(e) => setFormData({ ...formData, loveLetter: e.target.value })}
                className="min-h-[300px] text-base bg-secondary border-border rounded-xl resize-none"
                disabled={isGeneratingLetter}
              />
              <p className="mt-3 text-sm text-muted-foreground">
                {formData.loveLetter.length} {t('crear.letter.chars')}
              </p>
            </div>

            {/* Generate QR Section */}
            {formData.loveLetter && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="pt-8 border-t border-border"
              >
                <div className="text-center">
                  <motion.div
                    ref={qrRef}
                    className="w-56 h-56 mx-auto bg-card border border-border rounded-2xl flex items-center justify-center mb-6 p-4"
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                  >
                  {qrGenerated ? (
                      <QRCodeSVG
                        value={regaloUrl}
                        size={180}
                        level="H"
                        includeMargin={false}
                        fgColor="#e11d48"
                        bgColor="transparent"
                      />
                    ) : (
                      <div className="text-center">
                        <QrCode className="w-16 h-16 mx-auto text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">{t('crear.qr.title')}</p>
                      </div>
                    )}
                  </motion.div>
                  
                  {qrGenerated && (
                    <motion.p
                      className="text-xs text-muted-foreground mb-4 break-all px-4"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    >
                      {regaloUrl}
                    </motion.p>
                  )}
                  
                  {/* Payment Options Panel */}
                  {showPaymentOptions && !qrGenerated && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-gradient-to-b from-zinc-900 to-zinc-950 border border-zinc-800 rounded-2xl p-6 mb-6 text-left shadow-2xl"
                    >
                      <div className="text-center mb-6">
                        <div className="inline-flex items-center justify-center w-12 h-12 bg-purple-500/10 rounded-xl mb-3">
                          <Gift className="w-6 h-6 text-purple-400" />
                        </div>
                        <h3 className="text-xl font-bold text-white">{t('crear.generate.title')}</h3>
                        <p className="text-sm text-zinc-400 mt-1">{t('crear.generate.subtitle')}</p>
                      </div>

                      
                      
                      {/* Payment Button */}
                      <Button 
  size="lg"
  className="w-full mb-4 bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-500 hover:to-purple-400 text-white font-semibold py-6 text-lg shadow-lg shadow-purple-500/25"
  onClick={handlePayment}
  disabled={isSaving}
>
  {isSaving ? (
    <>
      <Loader2 className="w-5 h-5 animate-spin" />
      {t('crear.payment.preparing')}
    </>
  ) : (
    <>
      <CreditCard className="w-5 h-5" />
      {t('crear.payment.button')} {regionalPriceLabel(country) ?? (paymentCurrency === 'brl' ? `R$${(paymentAmount / 100).toFixed(2).replace('.', ',')}` : `$${(paymentAmount / 100).toFixed(2)} USD`)}
    </>
  )}
</Button>

                      <div className="flex items-center justify-center gap-2 text-zinc-500 text-xs mb-4">
                        <Shield className="w-3 h-3" />
                        <span>{t('crear.payment.secure')}</span>
                      </div>
                      
                      <div className="flex items-center gap-4 my-4">
                        <div className="flex-1 h-px bg-zinc-800" />
                        <span className="text-sm text-zinc-500">{t('crear.payment.or')}</span>
                        <div className="flex-1 h-px bg-zinc-800" />
                      </div>
                      
                      {/* Activation Code Input */}
                      <div className="space-y-3">
                        <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                          <Ticket className="w-4 h-4 text-purple-400" />
                          {t('crear.code.title')}
                        </label>
                        <div className="flex gap-2">
                          <Input
                            placeholder={t('crear.code.placeholder')}
                            value={activationCode}
                            onChange={(e) => setActivationCode(e.target.value.toUpperCase())}
                            className="flex-1 bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500 uppercase"
                            disabled={isValidatingCode}
                          />
                          <Button 
                            variant="outline"
                            onClick={handleActivationCode}
                            disabled={isValidatingCode || !activationCode.trim()}
                            className="bg-zinc-800 border-zinc-700 hover:bg-zinc-700"
                          >
                            {isValidatingCode ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Check className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                        <p className="text-xs text-zinc-500">
                          {t('crear.code.info')}
                        </p>
                      </div>
                      
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="w-full mt-4 text-zinc-400 hover:text-white hover:bg-zinc-800"
                        onClick={() => setShowPaymentOptions(false)}
                      >
                        {t('crear.cancel')}
                      </Button>
                    </motion.div>
                  )}
                  
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    {!qrGenerated && !showPaymentOptions ? (
                      <Button variant="default" size="lg" onClick={handleGenerate} disabled={isSaving}>
                        {isSaving ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            {t('crear.qr.preparing')}
                          </>
                        ) : (
                          <>
                            <QrCode className="w-5 h-5" />
                            {t('crear.qr.generate')}
                          </>
                        )}
                      </Button>
                    ) : qrGenerated ? (
                      <>
                        <Button variant="default" size="lg" onClick={handleDownloadQR}>
                          <Download className="w-5 h-5" />
                          {t('crear.qr.download')}
                        </Button>
                        <a href={regaloUrl}>
                          <Button variant="outline" size="lg">
                            {t('crear.qr.view')}
                          </Button>
                        </a>
                      </>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Personalized Card Section */}
            {qrGenerated && savedSlug && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="pt-8 border-t border-border"
              >
                <PersonalizedCard
                  person1={formData.person1}
                  person2={formData.person2}
                  qrUrl={regaloUrl}
                  photoUrl={formData.photoUrl}
                  startDate={formData.startDate}
                />
              </motion.div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-primary fill-primary" />
            <span className="font-semibold">Memory Link</span>
          </Link>
          <LanguageToggle />
        </div>
      </header>

      {/* Progress Steps */}
      <div className="border-b border-border bg-card/30">
        <div className="container mx-auto px-4 py-6">
          <div className="flex justify-center items-center gap-4 md:gap-8">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className="flex flex-col items-center">
                  <motion.div
                    className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center transition-all",
                      currentStep >= step.id
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground"
                    )}
                    whileHover={{ scale: 1.05 }}
                  >
                    {currentStep > step.id ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <step.icon className="w-5 h-5" />
                    )}
                  </motion.div>
                  <span className={cn(
                    "text-xs mt-2 hidden md:block",
                    currentStep >= step.id ? "text-foreground" : "text-muted-foreground"
                  )}>
                    {step.title}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div className={cn(
                    "w-12 md:w-24 h-0.5 mx-2 md:mx-4",
                    currentStep > step.id ? "bg-primary" : "bg-border"
                  )} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Form Content */}
      <section className="py-12 px-4">
        <div className="container mx-auto max-w-xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <div className="text-center mb-8">
                <h1 className="text-2xl md:text-3xl font-semibold mb-2">
                  {steps[currentStep - 1].title}
                </h1>
                <p className="text-muted-foreground">{steps[currentStep - 1].description}</p>
              </div>

              <div className="glass-card p-6 md:p-8">
                {renderStepContent()}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            <Button
              variant="outline"
              onClick={handlePrev}
              disabled={currentStep === 1}
              className={currentStep === 1 ? "invisible" : ""}
            >
              <ArrowLeft className="w-4 h-4" />
              {t('crear.nav.prev')}
            </Button>

            {currentStep < steps.length && (
              <Button variant="default" onClick={handleNext}>
                {t('crear.nav.next')}
                <ArrowRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </section>
      {paymentModalOpen && clientSecret && (
        <StripePaymentModal
          open={paymentModalOpen}
          clientSecret={clientSecret}
          onClose={() => setPaymentModalOpen(false)}
          giftPageId={savedGiftPageId || undefined}
          onPaid={() => {
            setPaymentModalOpen(false);
            setQrGenerated(true);
            setShowPaymentOptions(false);
            toast({
              title: t('toast.payment.success'),
              description: t('toast.payment.success.desc'),
            });
          }}
          amount={paymentAmount}
          currency={paymentCurrency}
        />
      )}

      {usdtModalOpen && savedGiftPageId && (
        <UsdtPaymentModal
          open={usdtModalOpen}
          giftPageId={savedGiftPageId}
          onClose={() => setUsdtModalOpen(false)}
          onPaid={() => {
            setUsdtModalOpen(false);
            setQrGenerated(true);
            setShowPaymentOptions(false);
            toast({
              title: t('toast.payment.success'),
              description: t('toast.payment.success.desc'),
            });
          }}
        />
      )}
    </main>
  );
};

export default CrearPage;
