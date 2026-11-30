CREATE TABLE public.usdt_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tx_hash text NOT NULL UNIQUE,
  gift_page_id uuid NOT NULL,
  amount numeric NOT NULL,
  from_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.usdt_payments TO service_role;
ALTER TABLE public.usdt_payments ENABLE ROW LEVEL SECURITY;