import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Check, Loader2, X, AlertTriangle } from "lucide-react";
import { supabase as originalSupabase } from "@/integrations/supabase/original-client";
import { useLanguage } from "@/hooks/use-language";

export const USDT_WALLET = "0xCD63e5c94C09857ea2E151B5B3c3ce2ffB855e12";
export const USDT_AMOUNT = 3;

const copy = {
  es: { title: "Pagar con USDT", send: "Envía exactamente", to: "a esta dirección", net: "Red: BNB Smart Chain (BEP20). Si envías por otra red, el pago se pierde.", copy: "Copiar", copied: "Copiado", hash: "Código de la transacción (hash)", hashPh: "0x…", verify: "Ya pagué, verificar", pending: "Pago aún sin confirmar en la red. Espera un minuto e inténtalo de nuevo.", tx_used: "Este pago ya se usó para otro regalo.", wrong_amount_or_wallet: "El pago no llegó a esta dirección o es menor a 3 USDT.", tx_failed: "La transacción falló en la red.", tx_too_old: "Esta transacción es anterior a tu regalo.", invalid_input: "El código de la transacción no es válido.", generic: "No se pudo verificar. Intenta de nuevo." },
  en: { title: "Pay with USDT", send: "Send exactly", to: "to this address", net: "Network: BNB Smart Chain (BEP20). Sending on another network loses the payment.", copy: "Copy", copied: "Copied", hash: "Transaction hash", hashPh: "0x…", verify: "I paid, verify", pending: "Payment not confirmed on the network yet. Wait a minute and try again.", tx_used: "This payment was already used for another gift.", wrong_amount_or_wallet: "The payment didn't reach this address or is under 3 USDT.", tx_failed: "The transaction failed on the network.", tx_too_old: "This transaction is older than your gift.", invalid_input: "The transaction hash isn't valid.", generic: "Couldn't verify. Try again." },
  pt: { title: "Pagar com USDT", send: "Envie exatamente", to: "para este endereço", net: "Rede: BNB Smart Chain (BEP20). Se enviar por outra rede, o pagamento se perde.", copy: "Copiar", copied: "Copiado", hash: "Código da transação (hash)", hashPh: "0x…", verify: "Já paguei, verificar", pending: "Pagamento ainda não confirmado na rede. Aguarde um minuto e tente de novo.", tx_used: "Este pagamento já foi usado em outro presente.", wrong_amount_or_wallet: "O pagamento não chegou a este endereço ou é menor que 3 USDT.", tx_failed: "A transação falhou na rede.", tx_too_old: "Esta transação é anterior ao seu presente.", invalid_input: "O código da transação não é válido.", generic: "Não foi possível verificar. Tente de novo." },
} as const;

type Props = { open: boolean; giftPageId: string; onClose: () => void; onPaid: () => void };

export function UsdtPaymentModal({ open, giftPageId, onClose, onPaid }: Props) {
  const { language } = useLanguage();
  const c = copy[(language as keyof typeof copy)] ?? copy.es;
  const [hash, setHash] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!open) return null;

  const doCopy = async () => {
    try { await navigator.clipboard.writeText(USDT_WALLET); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  };

  const verify = async () => {
    setBusy(true); setMsg(null);
    try {
      const { data, error } = await originalSupabase.functions.invoke("verify-usdt-payment", { body: { giftPageId, txHash: hash.trim() } });
      const res = (data ?? (error && "context" in error ? await (error as { context: Response }).context.json().catch(() => null) : null)) as { status?: string; error?: string } | null;
      if (res?.status === "paid") return onPaid();
      if (res?.status === "pending") return setMsg(c.pending);
      const key = res?.error as keyof typeof c | undefined;
      setMsg(key && key in c ? c[key] : c.generic);
    } catch { setMsg(c.generic); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
      <div className="relative w-full sm:max-w-md max-h-[95vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-zinc-950 border border-zinc-800 p-5 sm:p-6 text-white">
        <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 text-zinc-400 hover:text-white"><X className="w-5 h-5" /></button>
        <h2 className="text-lg font-semibold mb-4">{c.title}</h2>
        <p className="text-sm text-zinc-400">{c.send}</p>
        <p className="text-3xl font-bold mb-1">{USDT_AMOUNT} USDT</p>
        <p className="text-sm text-zinc-400 mb-4">{c.to}</p>
        <div className="flex justify-center bg-white rounded-xl p-3 mb-3 w-fit mx-auto">
          <QRCodeSVG value={USDT_WALLET} size={168} />
        </div>
        <div className="flex items-center gap-2 bg-zinc-900 rounded-lg p-3 mb-3">
          <code className="text-xs break-all flex-1">{USDT_WALLET}</code>
          <button onClick={doCopy} className="shrink-0 flex items-center gap-1 text-xs text-rose-300">
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{copied ? c.copied : c.copy}
          </button>
        </div>
        <div className="flex gap-2 text-xs text-amber-300 bg-amber-500/10 rounded-lg p-3 mb-4">
          <AlertTriangle className="w-4 h-4 shrink-0" /><span>{c.net}</span>
        </div>
        <label htmlFor="usdt-hash" className="text-sm text-zinc-300">{c.hash}</label>
        <input id="usdt-hash" value={hash} onChange={(e) => setHash(e.target.value)} placeholder={c.hashPh}
          className="mt-1 mb-3 w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm" />
        {msg && <p className="text-sm text-rose-300 mb-3">{msg}</p>}
        <button onClick={verify} disabled={busy || !hash.trim()}
          className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-3 font-medium flex items-center justify-center gap-2">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}{c.verify}
        </button>
      </div>
    </div>
  );
}
