import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SettingsSection } from './SettingsSection.jsx';

describe('SettingsSection', () => {
  it('renders without props, as an empty section under an empty heading', () => {
    const { container } = render(<SettingsSection />);

    const section = container.querySelector('section');
    expect(section.className).toBe('settings-section');
    expect(section.getAttribute('id')).toBeNull();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('');
    expect(section.querySelector('.settings-section__body').childElementCount).toBe(0);
  });

  it('is a region named by its heading, which the navigation reaches by its id', () => {
    render(
      <SettingsSection id="jeu" title="Plateau et jeu">
        <p>Réglage</p>
      </SettingsSection>
    );

    const section = screen.getByRole('region', { name: 'Plateau et jeu' });
    expect(section.getAttribute('id')).toBe('jeu');
    expect(section.querySelector('.settings-section__body').textContent).toBe('Réglage');
  });
});
