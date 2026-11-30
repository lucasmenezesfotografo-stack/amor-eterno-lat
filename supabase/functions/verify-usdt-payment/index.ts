import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";

// USDT on BNB Smart Chain (BEP20), 18 decimals.
const USDT_CONTRACT = "0x55d398326f99059ff775485246999027b3197955";
const WALLET = "0xcd63e5c94c09857ea2e151b5b3c3ce2ffb855e12";
const MIN_AMOUNT = 3n * 10n ** 18n; // 3 USDT
const MIN_CONFIRMATIONS = 3n;
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const RPCS = ["https://bsc-dataseed.binance.org", "https://bsc-dataseed1.defibit.io", "https://bsc.publicnode.com"];
const ORIGINAL_URL = "https://fioykldgrzedxyxpgomf.supabase.co";

const Body = z.object({
  giftPageId: z.string().uuid(),
  txHash: z.string().trim().regex(/^0x[0-9a-fA-F]{64}$/),
});

async function rpc(method: string, params: unknown[]) {
  let lastErr: unknown;
  for (const url of RPCS) {
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      });
      const j = await r.json();
      if (j.error) throw new Error(j.error.message);
      return j.result;
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return json({ status: "invalid", error: "invalid_input" }, 400);
    const giftPageId = parsed.data.giftPageId;
    const txHash = parsed.data.txHash.toLowerCase();

    const originalKey = Deno.env.get("ORIGINAL_SUPABASE_SERVICE_ROLE_KEY");
    if (!originalKey) return json({ status: "error", error: "not_configured" }, 500);
    const original = createClient(ORIGINAL_URL, originalKey);
    const cloud = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: page } = await original.from("gift_pages").select("id, created_at, is_active").eq("id", giftPageId).maybeSingle();
    if (!page) return json({ status: "invalid", error: "page_not_found" }, 404);
    if (page.is_active) return json({ status: "paid" });

    const { data: used } = await cloud.from("usdt_payments").select("gift_page_id").eq("tx_hash", txHash).maybeSingle();
    if (used) return json(used.gift_page_id === giftPageId ? { status: "paid" } : { status: "invalid", error: "tx_used" }, used.gift_page_id === giftPageId ? 200 : 409);

    const receipt = await rpc("eth_getTransactionReceipt", [txHash]);
    if (!receipt) return json({ status: "pending" });
    if (receipt.status !== "0x1") return json({ status: "invalid", error: "tx_failed" }, 400);

    let paid = 0n; let from: string | null = null;
    for (const log of receipt.logs ?? []) {
      if (log.address?.toLowerCase() !== USDT_CONTRACT) continue;
      if (log.topics?.[0] !== TRANSFER_TOPIC) continue;
      const to = "0x" + String(log.topics[2]).slice(26).toLowerCase();
      if (to !== WALLET) continue;
      paid += BigInt(log.data);
      from = "0x" + String(log.topics[1]).slice(26);
    }
    if (paid < MIN_AMOUNT) return json({ status: "invalid", error: "wrong_amount_or_wallet" }, 400);

    const current = BigInt(await rpc("eth_blockNumber", []));
    if (current - BigInt(receipt.blockNumber) + 1n < MIN_CONFIRMATIONS) return json({ status: "pending" });

    // The payment must happen after the gift page was created, so old transfers can't be claimed.
    const block = await rpc("eth_getBlockByNumber", [receipt.blockNumber, false]);
    const blockTime = Number(BigInt(block.timestamp)) * 1000;
    if (blockTime < new Date(page.created_at).getTime() - 5 * 60 * 1000) return json({ status: "invalid", error: "tx_too_old" }, 400);

    const { error: insErr } = await cloud.from("usdt_payments").insert({
      tx_hash: txHash, gift_page_id: giftPageId, amount: Number(paid) / 1e18, from_address: from,
    });
    if (insErr) return json({ status: "invalid", error: "tx_used" }, 409);

    const { error: upErr } = await original.from("gift_pages")
      .update({ is_active: true, paid_at: new Date().toISOString(), expires_at: null, stripe_payment_intent_id: `usdt:${txHash}` })
      .eq("id", giftPageId);
    if (upErr) {
      console.error("activate failed", upErr);
      return json({ status: "error", error: "activate_failed" }, 500);
    }
    return json({ status: "paid" });
  } catch (e) {
    console.error(e);
    return json({ status: "error", error: "server_error" }, 500);
  }
});
