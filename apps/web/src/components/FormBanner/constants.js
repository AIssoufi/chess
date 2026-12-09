/** The tones of a banner of a form: an error, or a confirmation. */
export const BANNER_TONES = Object.freeze({ error: 'error', ok: 'ok' });

/**
 * The icon of each tone, on a grid of 24, as "Compte modales" draws them: the warning sign of
 * « Erreur de connexion », the check of « Adresse confirmée ».
 */
export const BANNER_ICON_PATHS = Object.freeze({
  error:
    'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  ok: 'M20 6 9 17l-5-5',
});
