import { useId } from 'react';
import { Link } from 'react-router';
import { toPieceGlyph } from '../../../utils/pieces.js';
import { ROUTE_PATHS } from '../../constants.js';
import { HISTORY_TEXTS } from '../constants.js';
import './HistoryEmpty.css';

/**
 * The history of an account without any game, after « Profil : aucune partie » of "États vides": a
 * knight, a heading, a sentence and « Jouer maintenant », which leads home, on a dotted ground. The
 * sentence of the mockup speaks of ranked games and Elo, which do not exist yet: this one says what
 * the screen will show (deviation of #496). It needs a router around it.
 */
export function HistoryEmpty() {
  const titleId = useId();
  return (
    <section className="history-empty" aria-labelledby={titleId}>
      <div className="history-empty__card">
        <span className="history-empty__tile" aria-hidden="true">
          <span className="history-empty__knight">{toPieceGlyph('knight')}</span>
        </span>
        <h2 className="history-empty__title" id={titleId}>
          {HISTORY_TEXTS.emptyTitle}
        </h2>
        <p className="history-empty__text">{HISTORY_TEXTS.emptyText}</p>
        <Link className="ec-btn ec-btn--primary ec-btn--sm" to={ROUTE_PATHS.home}>
          {HISTORY_TEXTS.play}
        </Link>
      </div>
    </section>
  );
}
