import { describe, expect, it } from 'vitest';
import {
  ACCOUNT_ERROR_CODES,
  CONFIRMATION_CALLBACK_PATH,
} from '../../web/src/account/constants.js';
import { ACCOUNT_RULES } from '../../web/src/routes/SignIn/constants.js';
import {
  DIGIT_PATTERN,
  LETTER_PATTERN,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  WEAK_PASSWORD_CODE,
} from '../src/auth/constants.js';
import {
  PSEUDO_ERROR_CODES,
  PSEUDO_NORMALIZATION_FORM,
  PSEUDO_PATTERN,
} from '../src/profile/constants.js';

describe('the rules that the sign-in screen checks before it sends a form', () => {
  it('are those of the Worker for a pseudo', () => {
    expect(ACCOUNT_RULES.pseudoPattern.source).toBe(PSEUDO_PATTERN.source);
    expect(ACCOUNT_RULES.pseudoPattern.flags).toBe(PSEUDO_PATTERN.flags);
    expect(ACCOUNT_RULES.pseudoNormalizationForm).toBe(PSEUDO_NORMALIZATION_FORM);
  });

  it('are those of the Worker for a password', () => {
    expect(ACCOUNT_RULES.passwordMinLength).toBe(PASSWORD_MIN_LENGTH);
    expect(ACCOUNT_RULES.passwordMaxLength).toBe(PASSWORD_MAX_LENGTH);
    expect(ACCOUNT_RULES.letterPattern.source).toBe(LETTER_PATTERN.source);
    expect(ACCOUNT_RULES.digitPattern.source).toBe(DIGIT_PATTERN.source);
  });

  it('read the codes of the errors that the Worker adds to those of Better Auth', () => {
    expect(ACCOUNT_ERROR_CODES.pseudoTaken).toBe(PSEUDO_ERROR_CODES.taken);
    expect(ACCOUNT_ERROR_CODES.invalidPseudo).toBe(PSEUDO_ERROR_CODES.invalid);
    expect(ACCOUNT_ERROR_CODES.passwordTooWeak).toBe(WEAK_PASSWORD_CODE);
  });

  it('lead the confirmation link to a page of the app', () => {
    expect(CONFIRMATION_CALLBACK_PATH.startsWith('/')).toBe(true);
  });
});
