import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SoftButton } from './SoftButton';
import { CloseButton } from './CloseButton';
import { PaperTitle } from './PaperTitle';

describe('SoftButton', () => {
  it('renders nothing when the link is missing (href null)', () => {
    const { container } = render(<SoftButton variant="dark" href={null}>GitHub</SoftButton>);
    expect(container).toBeEmptyDOMElement();
  });

  it('opens external links in a new tab safely', () => {
    render(<SoftButton variant="light" href="https://example.org/x" external>Demo</SoftButton>);
    const a = screen.getByRole('link', { name: 'Demo' });
    expect(a).toHaveAttribute('target', '_blank');
    expect(a.getAttribute('rel')).toContain('noopener');
  });

  it('is a button when it has no href', () => {
    const onClick = vi.fn();
    render(<SoftButton variant="dark" onClick={onClick}>Go</SoftButton>);
    screen.getByRole('button', { name: 'Go' }).click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('CloseButton', () => {
  it('is an accessible button with the given label', () => {
    render(<CloseButton label="Закрыть" onClick={() => {}} />);
    expect(screen.getByRole('button', { name: 'Закрыть' })).toBeInTheDocument();
  });
});

describe('PaperTitle', () => {
  it('closes the last paper line with a coral accent dot', () => {
    const { container } = render(<PaperTitle as="h1" lines={['Привет,', 'я Виктория']} accent />);
    const lines = container.querySelectorAll('[data-paper-line]');
    expect(lines).toHaveLength(2);
    expect(lines[1].querySelector('[data-accent]')).toHaveTextContent('.');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Привет, я Виктория.');
  });
});
