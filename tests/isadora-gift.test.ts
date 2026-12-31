import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ISADORA_GIFT_SLUG, localizeIsadoraGift } from '../src/lib/isadora-gift';

const originalLetter = `Mi amor Daniel,

Desde el día 4 de julio de 2023, mi vida cobró un nuevo significado.

Cada momento a tu lado es un regalo que guardo en el corazón. Me haces querer ser una mejor persona cada día, y contigo descubrí el verdadero significado del amor.

Gracias por elegir construir esta historia conmigo. Prometo seguir amándote con la misma intensidad de siempre.

Con todo mi amor,
Isadora`;
const gift = { slug: ISADORA_GIFT_SLUG, love_letter: originalLetter, memories: [{ title: 'Recuerdo especial 1', caption: '', imageUrl: 'original-photo.webp' }] };

describe('Isadora gift localization', () => {
  it('leaves all other gifts completely untouched', () => {
    const other = { ...gift, slug: 'another-gift' };
    assert.equal(localizeIsadoraGift(other, 'pl'), other);
  });
  it('translates the existing letter into each supported language without changing the date or author', () => {
    for (const [language, opening, date] of [
      ['es', 'Mi amor Daniel,', '4 de julio de 2023'],
      ['pt', 'Meu amor Daniel,', '4 de julho de 2023'],
      ['en', 'My love Daniel,', 'July 4, 2023'],
      ['it', 'Amore mio Daniel,', '4 luglio 2023'],
      ['pl', 'Moja miłości, Danielu,', '4 lipca 2023'],
    ] as const) {
      const localized = localizeIsadoraGift(gift, language);
      assert.ok(localized.love_letter.startsWith(opening));
      assert.ok(localized.love_letter.includes(date));
      assert.ok(localized.love_letter.endsWith('Isadora'));
    }
  });
  it('preserves original data and photo URLs while localizing generic memory titles', () => {
    const result = localizeIsadoraGift(gift, 'pl');
    assert.equal(result.memories[0].title, 'Wyjątkowe wspomnienie 1');
    assert.equal(result.memories[0].imageUrl, gift.memories[0].imageUrl);
    assert.equal(gift.love_letter, originalLetter);
    assert.equal(gift.memories[0].title, 'Recuerdo especial 1');
  });
  it('does not overwrite future authored content or invent memory events', () => {
    const edited = { ...gift, love_letter: 'New personal letter', memories: [{ title: 'A real event', caption: 'Personal words', imageUrl: 'photo.webp' }] };
    const result = localizeIsadoraGift(edited, 'pl');
    assert.equal(result.love_letter, edited.love_letter);
    assert.deepEqual(result.memories, edited.memories);
  });
});