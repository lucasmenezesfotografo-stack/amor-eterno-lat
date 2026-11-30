// Display labels for country-specific prices. The amount actually charged is
// decided server-side in create-payment-intent from the Stripe price IDs.
const EUROPE_EUR = [
  'AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PT','RO','SK','SI','ES','SE',
  'CH','NO','IS','GB','AD','MC','SM','VA','LI','ME','AL','RS','BA','MK','XK',
];

export function regionalPriceLabel(country: string | null): string | null {
  const c = (country || '').toUpperCase();
  switch (c) {
    case 'BR': return 'R$15';
    case 'CO': return 'COP 10.055,34';
    case 'AR': return 'ARS 4.350';
    case 'CL': return 'CLP 3.000';
    case 'PL': return '13 zł';
    case 'MX': return 'MX$60';
    case 'VE': return '3 USDT';
  }
  return EUROPE_EUR.includes(c) ? '3 €' : null;
}

/** Replace the default "$3 USD" mentions in a copy string with the local price. */
export function localizePrice(text: string, country: string | null): string {
  const label = regionalPriceLabel(country);
  if (!label) return text;
  return text.replace(/\$3(?![\d.,]\d)(?: USD)?|\b3 USD/g, label);
}
