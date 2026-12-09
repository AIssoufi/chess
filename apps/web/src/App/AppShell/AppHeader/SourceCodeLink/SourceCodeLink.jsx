import { SOURCE_CODE_URL } from '../../../../constants/sourceCode.js';
import { SOURCE_CODE_LABEL } from './constants.js';
import { GitHubIcon } from './GitHubIcon/GitHubIcon.jsx';

/**
 * The link of the header to the code of the site on GitHub: an icon button of the design system,
 * which opens the repository in a new tab, as the « En-tête » artboard draws it.
 */
export function SourceCodeLink() {
  return (
    <a
      className="ec-icon-btn"
      href={SOURCE_CODE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={SOURCE_CODE_LABEL}
    >
      <GitHubIcon />
    </a>
  );
}
