import type { Language } from "../hooks/use-language";

export const ISADORA_GIFT_SLUG = "isadora-daniel-mr3ugqwa-rkx9";

const letters: Record<Language, string> = {
  es: `Mi amor Daniel,

Desde el día 4 de julio de 2023, mi vida cobró un nuevo significado.

Cada momento a tu lado es un regalo que guardo en el corazón. Me haces querer ser una mejor persona cada día, y contigo descubrí el verdadero significado del amor.

Gracias por elegir construir esta historia conmigo. Prometo seguir amándote con la misma intensidad de siempre.

Con todo mi amor,
Isadora`,
  pt: `Meu amor Daniel,

Desde o dia 4 de julho de 2023, minha vida ganhou um novo significado.

Cada momento ao seu lado é um presente que guardo no coração. Você me faz querer ser uma pessoa melhor a cada dia, e com você descobri o verdadeiro significado do amor.

Obrigada por escolher construir esta história comigo. Prometo continuar amando você com a mesma intensidade de sempre.

Com todo o meu amor,
Isadora`,
  en: `My love Daniel,

Since July 4, 2023, my life has taken on a new meaning.

Every moment by your side is a gift I keep in my heart. You make me want to be a better person every day, and with you I discovered the true meaning of love.

Thank you for choosing to build this story with me. I promise to keep loving you with the same intensity as always.

With all my love,
Isadora`,
  it: `Amore mio Daniel,

Dal 4 luglio 2023, la mia vita ha assunto un nuovo significato.

Ogni momento al tuo fianco è un regalo che custodisco nel cuore. Mi fai desiderare di essere una persona migliore ogni giorno, e con te ho scoperto il vero significato dell'amore.

Grazie per aver scelto di costruire questa storia con me. Prometto di continuare ad amarti con la stessa intensità di sempre.

Con tutto il mio amore,
Isadora`,
  pl: `Moja miłości, Danielu,

Od 4 lipca 2023 roku moje życie nabrało nowego znaczenia.

Każda chwila u Twojego boku jest prezentem, który zachowuję w sercu. Sprawiasz, że każdego dnia chcę być lepszą osobą, a przy Tobie odkryłam prawdziwe znaczenie miłości.

Dziękuję, że wybierasz budowanie tej historii razem ze mną. Obiecuję nadal kochać Cię tak samo mocno jak zawsze.

Z całą moją miłością,
Isadora`,
};

export const giftInvitation: Record<Language, { title: string; description: string; action: string }> = {
  es: { title: "Tu historia también merece un regalo así", description: "Convierte sus fotos y tus palabras en un recuerdo para siempre.", action: "Crear mi regalo" },
  pt: { title: "Sua história também merece um presente assim", description: "Transforme suas fotos e palavras em uma lembrança para sempre.", action: "Criar meu presente" },
  en: { title: "Your story deserves a gift like this too", description: "Turn your photos and words into a memory to cherish forever.", action: "Create my gift" },
  it: { title: "Anche la tua storia merita un regalo così", description: "Trasforma le vostre foto e le tue parole in un ricordo per sempre.", action: "Crea il mio regalo" },
  pl: { title: "Twoja historia też zasługuje na taki prezent", description: "Zamień Wasze zdjęcia i swoje słowa we wspomnienie na zawsze.", action: "Stwórz mój prezent" },
};

const memoryLabels: Record<Language, string> = {
  es: "Recuerdo especial", pt: "Lembrança especial", en: "Special memory",
  it: "Ricordo speciale", pl: "Wyjątkowe wspomnienie",
};

interface LocalizableGift {
  slug: string;
  love_letter: string | null;
  memories?: { imageUrl: string; title?: string; caption: string }[] | null;
}

// Presentation-only override: never write translations back to the original gift.
export function localizeIsadoraGift<T extends LocalizableGift>(gift: T, language: Language): T {
  if (gift.slug !== ISADORA_GIFT_SLUG) return gift;
  return {
    ...gift,
    // Keep future edits by the owner intact rather than replace an unfamiliar letter.
    love_letter: gift.love_letter === letters.es ? letters[language] : gift.love_letter,
    memories: gift.memories?.map(memory => {
      const genericTitle = memory.title?.match(/^Recuerdo especial (\d+)$/);
      return genericTitle
        ? { ...memory, title: `${memoryLabels[language]} ${genericTitle[1]}` }
        : memory;
    }) ?? gift.memories,
  };
}