import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import {
  loadStripe,
  StripeElementsOptions,
  Appearance,
} from "@stripe/stripe-js";
import { useEffect, useState } from "react";
import {
  Loader2,
  X,
  Shield,
  Lock,
  CreditCard,
} from "lucide-react";
import { useLanguage } from "@/hooks/use-language";
import { ORIGINAL_SUPABASE_URL } from "@/integrations/supabase/original-client";

/* =========================
   STRIPE INIT
========================= */

const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

if (!stripeKey) {
  console.error("VITE_STRIPE_PUBLISHABLE_KEY not defined");
}

const stripePromise = stripeKey ? loadStripe(stripeKey) : null;

/* =========================
   STRIPE APPEARANCE
========================= */

const appearance: Appearance = {
  theme: "night",
  variables: {
    colorPrimary: "#a855f7",
    colorBackground: "#0c0c0f",
    colorText: "#ffffff",
    colorTextSecondary: "#a1a1aa",
    colorDanger: "#ef4444",
    borderRadius: "14px",
    fontFamily:
      "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
};

/* =========================
   CHECKOUT FORM
========================= */

type CheckoutFormProps = {
  onClose: () => void;
  onPaid: (paymentIntentId?: string) => void;
  amount: number;
  currency?: string;
  giftPageId?: string;
  appliedPromotion: {
    code: string;
    percentOff: number | null;
    amountOff: number | null;
  } | null;
};

function CheckoutForm({
  onClose,
  onPaid,
  amount,
  currency = 'usd',
  giftPageId,
  appliedPromotion,
}: CheckoutFormProps) {
  const { t, language } = useLanguage();
  const stripe = useStripe();
  const elements = useElements();

  const [processing, setProcessing] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) return;

    setProcessing(true);
    setError(null);

    const result = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        return_url: `${window.location.origin}/pago-exitoso`,
      },
    });

    if (result.error) {
      setError(result.error.message || (language === 'pl' ? "Błąd płatności" : language === 'en' ? "Payment error" : "Error al procesar el pago"));
      setProcessing(false);
    } else if (result.paymentIntent) {
      // Server-side verification (fallback, doesn't depend on webhook)
      if (giftPageId) {
        try {
          const verifyRes = await fetch(
            `${ORIGINAL_SUPABASE_URL}/functions/v1/verify-payment-intent`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                giftPageId,
                paymentIntentId: result.paymentIntent.id,
              }),
            }
          );
          const verifyData = await verifyRes.json();
          console.log("[payment] verify-payment-intent result:", verifyData);
        } catch (e) {
          console.warn("[payment] verify-payment-intent failed, webhook will handle:", e);
        }
      }
      onPaid(result.paymentIntent.id);
    } else {
      onPaid();
    }
  };

  const formatPrice = (cents: number) =>
    new Intl.NumberFormat(language === 'en' ? 'en-US' : language === 'pt' ? 'pt-BR' : language === 'it' ? 'it-IT' : language === 'pl' ? 'pl-PL' : 'es-ES', {
      style: "currency",
      currency: (currency || 'usd').toUpperCase(),
    }).format(['clp','jpy','krw','pyg','vnd'].includes((currency || 'usd').toLowerCase()) ? cents : cents / 100);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Security */}
      <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3">
        <Shield className="h-4 w-4 text-emerald-400" />
        <span className="text-sm text-emerald-400 font-medium">
          {t('stripe.powered')}
        </span>
      </div>

      {/* Promo */}
      {appliedPromotion && (
        <div className="flex justify-between items-center rounded-xl bg-purple-500/10 border border-purple-500/20 px-4 py-3">
          <span className="text-sm text-purple-300">
            {t('stripe.promo.discount')}: <b>{appliedPromotion.code}</b>
          </span>
          <span className="text-sm text-purple-400 font-semibold">
            {appliedPromotion.percentOff
              ? `-${appliedPromotion.percentOff}%`
              : `-${formatPrice(appliedPromotion.amountOff || 0)}`}
          </span>
        </div>
      )}

      {/* Price */}
      <div className="text-center">
        <div className="text-4xl font-bold">{formatPrice(amount)}</div>
        <p className="text-zinc-400 text-sm">
          {language === 'pl' ? 'Jednorazowa płatność • Dożywotni dostęp' : language === 'en' ? 'One-time payment • Lifetime access' : 'Pago único • Acceso de por vida'}
        </p>
      </div>

      {/* Stripe Element */}
      <div className="relative">
        <PaymentElement
          onReady={() => setReady(true)}
          options={{
            wallets: {
              applePay: "auto",
              googlePay: "auto",
            },
          }}
        />
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0c0c0f] rounded-xl">
            <Loader2 className="h-6 w-6 animate-spin text-purple-400" />
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Actions */}
      <button
        type="submit"
        disabled={!stripe || !ready || processing}
        className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-purple-500 py-4 font-semibold text-white disabled:opacity-50"
      >
        {processing ? t('stripe.processing') : t('stripe.pay')}
      </button>

      <button
        type="button"
        onClick={onClose}
        className="w-full rounded-xl border border-zinc-800 py-3 text-zinc-400 hover:text-white"
      >
        {t('crear.cancel')}
      </button>

      {/* Footer */}
      <div className="pt-3 border-t border-zinc-800 text-xs text-zinc-500 flex justify-center gap-4">
        <span className="flex items-center gap-1">
          <CreditCard className="h-4 w-4" /> {language === 'pl' ? 'Karty' : language === 'en' ? 'Cards' : 'Tarjetas'}
        </span>
        <span>Apple Pay</span>
        <span>Google Pay</span>
      </div>
    </form>
  );
}

/* =========================
   MODAL
========================= */

type StripePaymentModalProps = {
  open: boolean;
  clientSecret: string;
  onClose: () => void;
  onPaid: (paymentIntentId?: string) => void;
  amount?: number;
  currency?: string;
  giftPageId?: string;
  appliedPromotion?: {
    code: string;
    percentOff: number | null;
    amountOff: number | null;
  } | null;
};

export function StripePaymentModal({
  open,
  clientSecret,
  onClose,
  onPaid,
  amount = 500,
  currency = 'usd',
  giftPageId,
  appliedPromotion = null,
}: StripePaymentModalProps) {
  const { t, language } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (open && clientSecret) {
      const timer = setTimeout(() => setMounted(true), 50);
      return () => clearTimeout(timer);
    }
    setMounted(false);
  }, [open, clientSecret]);

  if (!open || !clientSecret || !stripePromise) return null;

  const options: StripeElementsOptions = {
    clientSecret,
    appearance,
    locale: (language === 'en' ? 'en' : language === 'pt' ? 'pt-BR' : language === 'it' ? 'it' : language === 'pl' ? 'pl' : 'es') as any,
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center transition ${
        mounted ? "bg-black/80 backdrop-blur-md" : "bg-black/0"
      }`}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative w-full max-w-md mx-4">
        <div className="relative bg-[#0c0c0f] border border-zinc-800 rounded-2xl p-6 max-h-[90dvh] overflow-y-auto">
          {/* Close */}
          <button
            onClick={onClose}
            className="sticky top-0 ml-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Header */}
          <div className="text-center mb-6">
            <Lock className="mx-auto mb-3 h-10 w-10 text-purple-400" />
            <h2 className="text-2xl font-bold">{t('stripe.title')}</h2>
            <p className="text-zinc-400 text-sm">
              {language === 'pl' ? 'Aktywuj swoją spersonalizowaną stronę prezentu' : language === 'en' ? 'Activate your personalized gift page' : 'Activa tu página de regalo personalizada'}
            </p>
          </div>

          <Elements stripe={stripePromise} options={options}>
            <CheckoutForm
              onClose={onClose}
              onPaid={onPaid}
              amount={amount}
              currency={currency}
              giftPageId={giftPageId}
              appliedPromotion={appliedPromotion}
            />
          </Elements>
        </div>
      </div>
    </div>
  );
}
