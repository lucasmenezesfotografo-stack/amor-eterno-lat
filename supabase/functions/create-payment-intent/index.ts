import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Pricing per market
// USD: $3.00 = 300 cents (current default)
// BRL: R$15.00 = 1500 centavos (Brazil) — also unlocks Pix
const USD_AMOUNT = 300;
const BRL_AMOUNT = 1500;

// Country-specific Stripe prices (amount + currency read from Stripe).
const EUROPE_EUR = [
  "AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU","IE","IT","LV","LT","LU","MT","NL","PT","RO","SK","SI","ES","SE",
  "CH","NO","IS","GB","AD","MC","SM","VA","LI","ME","AL","RS","BA","MK","XK",
];
const PRICE_BY_COUNTRY: Record<string, string> = {
  BR: "price_1UgPlzCGNOUldBA3A3AnSbXm",
  CO: "price_1TqyJ9CGNOUldBA3ksfCDlp8",
  AR: "price_1TfMrHCGNOUldBA3gnCzklYO",
  CL: "price_1UgPWCCGNOUldBA3T9onV0IK",
  PL: "price_1UgPYyCGNOUldBA3qO89yNFu",
  MX: "price_1UgPi0CGNOUldBA3T9JKVbnw",
};
const EUR_PRICE = "price_1UgPjCCGNOUldBA3po7mcKUr";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY not set");

    const { giftPageId, slug, email, promotionCode, country, language } =
      await req.json();

    if (!giftPageId || !slug) {
      throw new Error("giftPageId and slug are required");
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2025-08-27.basil",
    });

    // Detect Brazil → charge in BRL and enable Pix
    const countryCode = (country || "").toString().toUpperCase();
    const isBrazil = countryCode === "BR";

    let currency = isBrazil ? "brl" : "usd";
    let amountInCents = isBrazil ? BRL_AMOUNT : USD_AMOUNT;

    const priceId = PRICE_BY_COUNTRY[countryCode] ??
      (EUROPE_EUR.includes(countryCode) ? EUR_PRICE : null);
    if (priceId) {
      try {
        const price = await stripe.prices.retrieve(priceId);
        if (price.unit_amount && price.currency) {
          currency = price.currency;
          amountInCents = price.unit_amount;
        }
      } catch (e) {
        console.error("Regional price lookup failed, using default:", e);
      }
    }
    let appliedPromotion = null;

    if (promotionCode?.trim()) {
      const promoList = await stripe.promotionCodes.list({
        code: promotionCode.trim(),
        active: true,
        limit: 1,
      });

      if (promoList.data.length) {
        const coupon = promoList.data[0].coupon;

        if (coupon.percent_off) {
          amountInCents = Math.round(
            amountInCents * (1 - coupon.percent_off / 100)
          );
        } else if (coupon.amount_off) {
          amountInCents = Math.max(0, amountInCents - coupon.amount_off);
        }

        appliedPromotion = {
          code: promotionCode,
          couponId: coupon.id,
        };
      }
    }

    // automatic_payment_methods will surface Pix automatically when currency=brl
    // and Pix is enabled in the Stripe Dashboard (Payment Methods).
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency,
      automatic_payment_methods: { enabled: true },
      receipt_email: email ?? undefined,
      metadata: {
        giftPageId,
        slug,
        promotionCode: promotionCode ?? "",
        country: countryCode,
        language: language ?? "",
      },
    });

    return new Response(
      JSON.stringify({
        clientSecret: paymentIntent.client_secret,
        amount: amountInCents,
        currency,
        country: countryCode,
        appliedPromotion,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: corsHeaders }
    );
  }
});
