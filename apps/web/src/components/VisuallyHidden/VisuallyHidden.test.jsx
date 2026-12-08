import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VisuallyHidden } from './VisuallyHidden.jsx';

describe('VisuallyHidden', () => {
  it('keeps its text for screen readers in a span', () => {
    const { container } = render(<VisuallyHidden>Aux blancs de jouer.</VisuallyHidden>);

    const node = container.firstElementChild;
    expect(node.tagName).toBe('SPAN');
    expect(node.className).toBe('visually-hidden');
    expect(node.textContent).toBe('Aux blancs de jouer.');
  });

  it('takes a role and another element', () => {
    render(
      <>
        <VisuallyHidden role="status">Pat.</VisuallyHidden>
        <VisuallyHidden as="h1">Partie locale</VisuallyHidden>
      </>
    );

    expect(screen.getByRole('status').textContent).toBe('Pat.');
    expect(screen.getByRole('heading', { level: 1 }).className).toBe('visually-hidden');
  });

  it('renders an empty span without props', () => {
    const { container } = render(<VisuallyHidden />);

    expect(container.innerHTML).toBe('<span class="visually-hidden"></span>');
  });
});
