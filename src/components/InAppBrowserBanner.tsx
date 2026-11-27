import { useState, useEffect } from "react";
import { ExternalLink, Copy, AlertTriangle } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";

function detectInAppBrowser(): string | null {
  const ua = navigator.userAgent || "";
  if (/tiktok/i.test(ua) || /BytedanceWebview/i.test(ua) || /musical_ly/i.test(ua)) return "TikTok";
  if (/Instagram/i.test(ua) && !/Chrome/i.test(ua)) return "Instagram";
  if (/FBAN|FBAV/i.test(ua)) return "Facebook";
  if (/Snapchat/i.test(ua)) return "Snapchat";
  if (/Twitter/i.test(ua) || /TwitterAndroid/i.test(ua)) return "Twitter";
  return null;
}

export function useIsInAppBrowser() {
  const [browser, setBrowser] = useState<string | null>(null);
  useEffect(() => {
    setBrowser(detectInAppBrowser());
  }, []);
  return browser;
}

const COPY: Record<string, { title: (b: string) => string; body: (b: string) => string; tip1: string; tip2: string; open: string; copy: string; copied: string; paste: string; cont: string }> = {
  es: {
    title: () => "Abre esta página en el navegador de tu celular",
    body: (b) => `El navegador de ${b} bloquea las fotos y la página puede no funcionar correctamente.`,
    tip1: "Toca los 3 puntos (⋯) arriba y elige \"Abrir en el navegador\"",
    tip2: "O busca memoryl.ink en Google desde tu celular",
    open: "Abrir en el navegador", copy: "Copiar enlace", copied: "¡Enlace copiado!", paste: "Pégalo en Chrome o Safari", cont: "Continuar aquí de todos modos",
  },
  en: {
    title: () => "Open this page in your phone's browser",
    body: (b) => `${b}'s browser blocks photos and the page may not work properly.`,
    tip1: "Tap the 3 dots (⋯) at the top and choose \"Open in browser\"",
    tip2: "Or search memoryl.ink on Google from your phone",
    open: "Open in browser", copy: "Copy link", copied: "Link copied!", paste: "Paste it in Chrome or Safari", cont: "Continue here anyway",
  },
  pt: {
    title: () => "Abra esta página no navegador do seu celular",
    body: (b) => `O navegador do ${b} bloqueia as fotos e a página pode não funcionar direito.`,
    tip1: "Toque nos 3 pontinhos (⋯) no topo e escolha \"Abrir no navegador\"",
    tip2: "Ou pesquise memoryl.ink no Google do seu celular",
    open: "Abrir no navegador", copy: "Copiar link", copied: "Link copiado!", paste: "Cole no Chrome ou Safari", cont: "Continuar aqui mesmo assim",
  },
  it: {
    title: () => "Apri questa pagina nel browser del tuo telefono",
    body: (b) => `Il browser di ${b} blocca le foto e la pagina potrebbe non funzionare correttamente.`,
    tip1: "Tocca i 3 puntini (⋯) in alto e scegli \"Apri nel browser\"",
    tip2: "Oppure cerca memoryl.ink su Google dal tuo telefono",
    open: "Apri nel browser", copy: "Copia link", copied: "Link copiato!", paste: "Incollalo in Chrome o Safari", cont: "Continua qui comunque",
  },
  pl: {
    title: () => "Otwórz tę stronę w przeglądarce telefonu",
    body: (b) => `Przeglądarka ${b} blokuje zdjęcia i strona może nie działać poprawnie.`,
    tip1: "Stuknij 3 kropki (⋯) u góry i wybierz \"Otwórz w przeglądarce\"",
    tip2: "Lub wyszukaj memoryl.ink w Google na telefonie",
    open: "Otwórz w przeglądarce", copy: "Kopiuj link", copied: "Link skopiowany!", paste: "Wklej go w Chrome lub Safari", cont: "Mimo to kontynuuj tutaj",
  },
};

const InAppBrowserBanner = () => {
  const detected = useIsInAppBrowser();
  const forced = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("inapp") === "1";
  const browser = detected || (forced ? "TikTok" : null);
  const [dismissed, setDismissed] = useState(false);
  const { language } = useLanguage();
  const { toast } = useToast();

  if (!browser || dismissed) return null;

  const c = COPY[language] || COPY.es;
  const url = window.location.href;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement("input");
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    toast({ title: c.copied, description: c.paste });
  };

  const handleOpenExternal = () => {
    const isAndroid = /android/i.test(navigator.userAgent);
    if (isAndroid) {
      window.location.href = `intent://${url.replace(/^https?:\/\//, "")}#Intent;scheme=https;end`;
    } else {
      window.open(url, "_system");
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-card border border-primary/40 shadow-2xl p-6 sm:p-8 text-center">
        <div className="mx-auto w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold leading-tight text-foreground mb-3">{c.title(browser)}</h2>
        <p className="text-base sm:text-lg text-muted-foreground mb-5">{c.body(browser)}</p>
        <ol className="text-left space-y-3 mb-6">
          <li className="flex gap-3 items-start rounded-xl bg-background/60 p-3">
            <span className="shrink-0 w-7 h-7 rounded-full bg-primary text-primary-foreground font-bold flex items-center justify-center">1</span>
            <span className="text-base text-foreground">{c.tip1}</span>
          </li>
          <li className="flex gap-3 items-start rounded-xl bg-background/60 p-3">
            <span className="shrink-0 w-7 h-7 rounded-full bg-primary text-primary-foreground font-bold flex items-center justify-center">2</span>
            <span className="text-base text-foreground">{c.tip2.split("memoryl.ink")[0]}<strong className="text-primary">memoryl.ink</strong>{c.tip2.split("memoryl.ink")[1]}</span>
          </li>
        </ol>
        <div className="flex flex-col gap-3">
          <button onClick={handleOpenExternal} className="inline-flex items-center justify-center gap-2 h-12 rounded-xl bg-primary text-primary-foreground font-semibold text-base">
            <ExternalLink className="w-5 h-5" />{c.open}
          </button>
          <button onClick={handleCopy} className="inline-flex items-center justify-center gap-2 h-12 rounded-xl border border-border bg-background text-foreground font-semibold text-base">
            <Copy className="w-5 h-5" />{c.copy}
          </button>
          <button onClick={() => setDismissed(true)} className="text-sm text-muted-foreground underline mt-1">
            {c.cont}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InAppBrowserBanner;
