import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { signOut } from '../../../../../account/api.js';
import { ACCOUNT_ERROR_CODES } from '../../../../../account/constants.js';
import { useAccountSession } from '../../../../../account/hooks/useAccountSession/useAccountSession.js';
import { getSettingsSync } from '../../../../../account/settings-sync/sync.js';
import { getAccountErrorMessage, hasErrorCode } from '../../../../../account/utils.js';
import { StrokeIcon } from '../../../../../components/StrokeIcon/StrokeIcon.jsx';
import { useAnswerError } from '../../../../../hooks/useAnswerError/useAnswerError.js';
import { ROUTE_PATHS } from '../../../../../routes/constants.js';
import { ACCOUNT_ENTRY_TEXTS, MENU_ICON_PATHS, MENU_KEYS } from '../constants.js';
import { getDisplayName, getInitial, getMenuLabel, getNextMenuIndex } from '../utils.js';
import { useMenuDismiss } from './hooks/useMenuDismiss/useMenuDismiss.js';
import './AccountMenu.css';

/** The selector of the items of the menu, which the arrows move along. */
const MENU_ITEM_SELECTOR = '[role="menuitem"]';

/**
 * @typedef {object} AccountMenuProps
 * @property {{ pseudo?: string, email?: string } | null} [account] The account signed in.
 */

/**
 * The account entry of the header for a player signed in, after the « En-tête » artboard and the
 * menu of "Compte modales": a pill with the avatar and the pseudo, the avatar alone under 720 px,
 * which opens a menu with the account, « Historique des parties », « Paramètres » and « Se
 * déconnecter ». The rating and « Mon profil » come with their screens (deviation of #439), and the
 * avatar shows the first letter of the pseudo. The menu follows the menu button pattern: the
 * arrows, Home and End move along its items, Escape closes it and gives the focus back to the
 * button, and a press outside or the Tab key closes it. A sign-out first gives the account the
 * settings that it has not received, then leads home; a failed one keeps the session and says why,
 * until the answer to the next try (#563) or until the menu closes. It needs a router and a
 * `QueryClientProvider` around it.
 *
 * @param {AccountMenuProps} props
 */
export function AccountMenu({ account = null }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const openingIndexRef = useRef(0);
  const buttonId = useId();
  const menuId = useId();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { endSession } = useAccountSession();
  const name = getDisplayName(account);
  const initial = getInitial(account);

  const finishSignOut = () => {
    endSession();
    navigate(ROUTE_PATHS.home);
  };
  const mutation = useMutation({
    mutationFn: async () => {
      await getSettingsSync({ queryClient }).sendBeforeSignOut();
      return signOut();
    },
    onSuccess: finishSignOut,
    onError: (error) => {
      const isAlreadySignedOut = hasErrorCode({ error, code: ACCOUNT_ERROR_CODES.unauthorized });
      if (isAlreadySignedOut) finishSignOut();
    },
  });
  const { error: signOutError, answerId } = useAnswerError(mutation);
  const hasSignOutFailed =
    signOutError !== null &&
    !hasErrorCode({ error: signOutError, code: ACCOUNT_ERROR_CODES.unauthorized });
  const errorMessage = hasSignOutFailed ? getAccountErrorMessage(signOutError) : null;

  const close = () => {
    setIsOpen(false);
    mutation.reset();
  };
  useMenuDismiss({ isOpen, containerRef, onDismiss: close });

  useEffect(() => {
    if (!isOpen) return;
    const items = [...(menuRef.current?.querySelectorAll(MENU_ITEM_SELECTOR) ?? [])];
    items.at(openingIndexRef.current)?.focus();
  }, [isOpen]);

  /**
   * @param {number} index The item that takes the focus once the menu shows, from the end when it
   *   is negative: 0 for the first one, -1 for the last one.
   */
  const open = (index) => {
    openingIndexRef.current = index;
    setIsOpen(true);
  };

  /** @param {import('react').KeyboardEvent} event */
  const handleButtonKeyDown = (event) => {
    const isOpeningKey = event.key === MENU_KEYS.next || event.key === MENU_KEYS.previous;
    if (!isOpeningKey) return;
    event.preventDefault();
    open(event.key === MENU_KEYS.next ? 0 : -1);
  };

  /** @param {import('react').KeyboardEvent} event */
  const handleMenuKeyDown = (event) => {
    if (event.key === MENU_KEYS.close) {
      event.preventDefault();
      close();
      buttonRef.current?.focus();
      return;
    }
    const items = [...(menuRef.current?.querySelectorAll(MENU_ITEM_SELECTOR) ?? [])];
    const index = getNextMenuIndex({
      key: event.key,
      index: items.indexOf(document.activeElement),
      count: items.length,
    });
    if (index === null) return;
    event.preventDefault();
    items[index].focus();
  };

  /** @param {import('react').FocusEvent} event */
  const handleBlur = (event) => {
    const isFocusLeaving = !containerRef.current?.contains(event.relatedTarget);
    if (isOpen && isFocusLeaving && event.relatedTarget !== null) close();
  };

  return (
    <div className="account-menu" ref={containerRef} onBlur={handleBlur}>
      <button
        id={buttonId}
        ref={buttonRef}
        type="button"
        className="account-menu__button"
        aria-label={getMenuLabel(name)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => (isOpen ? close() : open(0))}
        onKeyDown={handleButtonKeyDown}
      >
        <span className="ec-avatar ec-avatar--me" aria-hidden="true">
          {initial}
        </span>
        <span className="account-menu__name">{name}</span>
      </button>
      {isOpen && (
        <div
          id={menuId}
          ref={menuRef}
          className="account-menu__list"
          role="menu"
          aria-labelledby={buttonId}
          onKeyDown={handleMenuKeyDown}
        >
          <div className="account-menu__account" role="presentation">
            <span className="ec-avatar ec-avatar--me account-menu__avatar" aria-hidden="true">
              {initial}
            </span>
            <span className="account-menu__identity">
              <span className="account-menu__pseudo">{name}</span>
              {typeof account?.email === 'string' && (
                <span className="account-menu__email">{account.email}</span>
              )}
            </span>
          </div>
          <Link
            className="account-menu__item"
            role="menuitem"
            tabIndex={-1}
            to={ROUTE_PATHS.history}
            onClick={close}
          >
            <StrokeIcon path={MENU_ICON_PATHS.history} />
            {ACCOUNT_ENTRY_TEXTS.history}
          </Link>
          <Link
            className="account-menu__item"
            role="menuitem"
            tabIndex={-1}
            to={ROUTE_PATHS.settings}
            onClick={close}
          >
            <StrokeIcon path={MENU_ICON_PATHS.settings} />
            {ACCOUNT_ENTRY_TEXTS.settings}
          </Link>
          <div className="account-menu__separator" role="separator" />
          <button
            type="button"
            className="account-menu__item account-menu__item--danger"
            role="menuitem"
            tabIndex={-1}
            aria-disabled={mutation.isPending}
            onClick={() => {
              if (!mutation.isPending) mutation.mutate();
            }}
          >
            <StrokeIcon path={MENU_ICON_PATHS.signOut} />
            {mutation.isPending ? ACCOUNT_ENTRY_TEXTS.signingOut : ACCOUNT_ENTRY_TEXTS.signOut}
          </button>
          {errorMessage !== null && (
            <p key={answerId} className="ec-help ec-help--error account-menu__error" role="alert">
              {errorMessage}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
