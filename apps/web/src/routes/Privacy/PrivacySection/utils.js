/**
 * Gives the pieces of a paragraph of the privacy policy: the paragraph itself when it is a list of
 * pieces, a lone string as its only piece, and no piece for any other value.
 *
 * @param {unknown} paragraph The paragraph, as `PRIVACY_SECTIONS` writes it.
 * @returns {readonly unknown[]} Its pieces, in order, which `TextPart` renders.
 * @example
 * readParagraphParts(['Voir les ', { text: 'Paramètres', to: '/parametres' }]); // the same list
 * readParagraphParts('Sans compte, aucun cookie.'); // ['Sans compte, aucun cookie.']
 * readParagraphParts(undefined); // []
 */
export function readParagraphParts(paragraph) {
  if (Array.isArray(paragraph)) return paragraph;
  if (typeof paragraph === 'string') return [paragraph];
  return [];
}
