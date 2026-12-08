import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SourceCodeLink } from './SourceCodeLink.jsx';

/** The link, found by its label. */
function getLink() {
  return screen.getByRole('link', { name: 'Code source sur GitHub (nouvel onglet)' });
}

describe('SourceCodeLink', () => {
  it('renders without props, as an icon button of the design system', () => {
    render(<SourceCodeLink />);

    expect([...getLink().classList]).toEqual(['ec-icon-btn']);
  });

  it('links to the repository of the site', () => {
    render(<SourceCodeLink />);

    expect(getLink().getAttribute('href')).toBe('https://github.com/AIssoufi/chess');
  });

  it('opens it in a new tab, which gets no hold on the page', () => {
    render(<SourceCodeLink />);

    expect(getLink().getAttribute('target')).toBe('_blank');
    expect(getLink().getAttribute('rel').split(' ')).toEqual(['noopener', 'noreferrer']);
  });

  it('holds the decorative mark of GitHub', () => {
    render(<SourceCodeLink />);

    expect(getLink().querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });
});
