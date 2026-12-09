import './ProfilePreview.css';

/**
 * A sample of what a profile keeps, beside "Suivez votre progression": a player, the rating, and
 * the wins, draws and losses as a bar and in words, with the example figures of the mockup. Its
 * bar is a picture of the three counts, which the words already give, so screen readers skip it.
 * It shows on a wide screen only, since "Mobile accueil" leaves it out.
 */
export function ProfilePreview() {
  return (
    <div className="home-profile home-wide-only" role="group" aria-label="Aperçu du profil">
      <div className="home-profile__head">
        <span className="home-profile__player">
          <span className="ec-avatar ec-avatar--md ec-avatar--me" aria-hidden="true">
            AI
          </span>
          <span className="home-profile__name">Issoufi</span>
        </span>
        <span className="home-profile__rating">1&#8239;254</span>
      </div>
      <div className="home-profile__bar" aria-hidden="true">
        <span className="home-profile__bar-part home-profile__bar-part--wins" />
        <span className="home-profile__bar-part home-profile__bar-part--draws" />
        <span className="home-profile__bar-part home-profile__bar-part--losses" />
      </div>
      <p className="home-profile__counts">
        <span>
          <b className="home-profile__count">118</b> victoires
        </span>
        <span>
          <b className="home-profile__count">22</b> nulles
        </span>
        <span>
          <b className="home-profile__count">74</b> défaites
        </span>
      </p>
    </div>
  );
}
