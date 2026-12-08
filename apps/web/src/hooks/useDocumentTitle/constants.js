/**
 * The title of the site, which the home page has alone and every other screen after its own name.
 * The served `index.html` holds it too, and the Better Stack monitor « Échecs accueil » looks for
 * it there (README, Uptime monitor settings): never change it without that monitor.
 */
export const SITE_TITLE = "Jeu d'échecs";

/**
 * What separates the name of a screen from `SITE_TITLE` in the title of the document, until the
 * designer answers deviation #298.
 */
export const TITLE_SEPARATOR = ' · ';
