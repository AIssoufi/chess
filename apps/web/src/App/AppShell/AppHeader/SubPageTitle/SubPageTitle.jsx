import { Link } from 'react-router';
import { StrokeIcon } from '../../../../components/StrokeIcon/StrokeIcon.jsx';
import { ICON_SIZE_PX } from '../constants.js';
import { BACK_ICON_PATH, BACK_LABEL } from './constants.js';
import './SubPageTitle.css';

/**
 * @typedef {object} SubPageTitleProps
 * @property {string} title The short name of the page, such as « Historique ».
 * @property {string} backPath The path that the arrow leads to.
 */

/**
 * The start of the header of a sub-page on a phone, after « Mobile historique »: an arrow that leads
 * back and the name of the page, in place of the logo and the navigation. The name is not the
 * heading of the page, which stays in its `main`. It needs a router around it.
 *
 * @param {SubPageTitleProps} props
 */
export function SubPageTitle({ title, backPath }) {
  return (
    <div className="sub-page-title">
      <Link className="sub-page-title__back" to={backPath} aria-label={BACK_LABEL}>
        <StrokeIcon path={BACK_ICON_PATH} size={ICON_SIZE_PX} />
      </Link>
      <span className="sub-page-title__name">{title}</span>
    </div>
  );
}
