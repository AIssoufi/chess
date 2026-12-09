import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Tabs } from './Tabs.jsx';

/** The two tabs of the sign-in screen. */
const TABS = Object.freeze([
  { id: 'connexion', label: 'Se connecter' },
  { id: 'inscription', label: 'Créer un compte' },
]);

/**
 * Renders the tabs with their panels, which the caller renders.
 *
 * @param {object} [props] The props of the tabs.
 */
function renderTabs(props = {}) {
  return render(
    <>
      <Tabs baseId="t" label="Connexion ou inscription" tabs={TABS} {...props} />
      <div id="t-connexion-panel" role="tabpanel" aria-labelledby="t-connexion-tab" />
      <div id="t-inscription-panel" role="tabpanel" aria-labelledby="t-inscription-tab" />
    </>
  );
}

describe('Tabs', () => {
  it('renders nothing without props', () => {
    const { container } = render(<Tabs />);

    expect(container.firstChild).toBeNull();
  });

  it('renders nothing without tabs or without the id of the list', () => {
    const { container } = render(
      <>
        <Tabs baseId="t" tabs={[]} />
        <Tabs tabs={TABS} />
      </>
    );

    expect(container.firstChild).toBeNull();
  });

  it('lists its tabs under its name, each controlling its panel', () => {
    renderTabs({ selectedId: 'inscription' });

    expect(screen.getByRole('tablist', { name: 'Connexion ou inscription' })).not.toBeNull();
    const [signIn, signUp] = screen.getAllByRole('tab');
    expect([signIn.textContent, signUp.textContent]).toEqual(['Se connecter', 'Créer un compte']);
    expect([signIn.getAttribute('aria-selected'), signUp.getAttribute('aria-selected')]).toEqual([
      'false',
      'true',
    ]);
    expect([signIn.tabIndex, signUp.tabIndex]).toEqual([-1, 0]);
    expect(signUp.getAttribute('aria-controls')).toBe('t-inscription-panel');
    expect(screen.getByRole('tabpanel', { name: 'Créer un compte' })).not.toBeNull();
  });

  it('selects the first tab for an unknown or missing id', () => {
    renderTabs({ selectedId: 'profil' });

    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Se connecter');
  });

  it('gives the tab that a press selects', () => {
    const onSelect = vi.fn();
    renderTabs({ onSelect });

    fireEvent.click(screen.getByRole('tab', { name: 'Créer un compte' }));

    expect(onSelect).toHaveBeenCalledWith('inscription');
  });

  it.each([
    ['ArrowRight', 'inscription', 'Créer un compte'],
    ['ArrowLeft', 'inscription', 'Créer un compte'],
    ['End', 'inscription', 'Créer un compte'],
    ['Home', 'connexion', 'Se connecter'],
  ])('selects with %s the tab %s and moves the focus to it', (key, id, label) => {
    const onSelect = vi.fn();
    renderTabs({ onSelect });
    const tab = screen.getByRole('tab', { name: 'Se connecter' });
    tab.focus();

    fireEvent.keyDown(tab, { key });

    expect(onSelect).toHaveBeenCalledWith(id);
    expect(document.activeElement.textContent).toBe(label);
  });

  it('lets the other keys through', () => {
    const onSelect = vi.fn();
    renderTabs({ onSelect });

    const event = fireEvent.keyDown(screen.getByRole('tab', { name: 'Se connecter' }), {
      key: 'Enter',
    });

    expect(event).toBe(true);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('takes a press and a key without a callback', () => {
    renderTabs();
    const tab = screen.getByRole('tab', { name: 'Créer un compte' });

    expect(() => {
      fireEvent.click(tab);
      fireEvent.keyDown(tab, { key: 'ArrowRight' });
    }).not.toThrow();
  });
});
