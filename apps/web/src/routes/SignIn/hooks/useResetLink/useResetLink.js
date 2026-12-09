import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { LINK_PARAMS } from '../../../../account/constants.js';
import { readResetLink, withoutLinkParams } from './utils.js';

/**
 * Reads the link of the e-mail of « Mot de passe oublié » that opened the sign-in screen: Better
 * Auth adds `token` to its address when the link is valid, `error` when it has expired or was used.
 * The hook keeps what it read, then takes both parameters out of the address, so that the token
 * leaves the history and a reload never opens the dialog again.
 *
 * @returns {import('./utils.js').ResetLink} The token of the link, or whether it failed.
 */
export function useResetLink() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [link] = useState(() => readResetLink(searchParams));
  const hasLinkParams = searchParams.has(LINK_PARAMS.token) || searchParams.has(LINK_PARAMS.error);

  useEffect(() => {
    if (!hasLinkParams) return;
    setSearchParams((params) => withoutLinkParams(params), { replace: true });
  }, [hasLinkParams, setSearchParams]);

  return link;
}
