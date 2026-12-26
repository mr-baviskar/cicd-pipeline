import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Reveal } from '@/components/landing/Reveal';
import { EndpointExplorer } from '@/components/landing/EndpointExplorer';
import { StatBand } from '@/components/landing/StatBand';
import { TechMarquee } from '@/components/landing/TechMarquee';
import { ConfirmDialog } from '@/components/ui/Overlays';
import { ENDPOINTS, MARQUEE_ITEMS } from '@/lib/landing';

describe('Reveal', () => {
  it('shows its children when IntersectionObserver is unavailable', () => {
    // jsdom has no IntersectionObserver, so the fallback must reveal at once.
    render(
      <Reveal>
        <p>Revealed content</p>
      </Reveal>
    );
    expect(screen.getByText('Revealed content')).toBeInTheDocument();
  });
});

describe('EndpointExplorer', () => {
  it('starts by showing every route', () => {
    render(<EndpointExplorer />);
    expect(screen.getByText(`Showing ${ENDPOINTS.length} of ${ENDPOINTS.length} routes`)).toBeInTheDocument();
  });

  it('filters the list when a method is chosen', () => {
    render(<EndpointExplorer />);
    const deletes = ENDPOINTS.filter((endpoint) => endpoint.method === 'DELETE').length;
    fireEvent.click(screen.getByRole('button', { name: /DELETE/ }));
    expect(screen.getByText(`Showing ${deletes} of ${ENDPOINTS.length} routes`)).toBeInTheDocument();
  });

  it('marks the active filter as pressed', () => {
    render(<EndpointExplorer />);
    const get = screen.getByRole('button', { name: /GET/ });
    fireEvent.click(get);
    expect(get).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('StatBand', () => {
  it('lists every headline metric', () => {
    render(<StatBand />);
    expect(screen.getByText('API endpoints')).toBeInTheDocument();
    expect(screen.getByText('CI/CD gates')).toBeInTheDocument();
    expect(screen.getByText('Stack layers')).toBeInTheDocument();
    expect(screen.getByText('Container images')).toBeInTheDocument();
  });
});

describe('TechMarquee', () => {
  it('renders the tool list twice for a seamless loop', () => {
    const { container } = render(<TechMarquee />);
    expect(container.textContent).toContain(MARQUEE_ITEMS[0]);
    const occurrences = container.textContent?.split(MARQUEE_ITEMS[0]).length ?? 0;
    expect(occurrences - 1).toBeGreaterThanOrEqual(2);
  });
});

describe('ConfirmDialog', () => {
  it('runs the confirm handler when the primary action is clicked', () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Log out?"
        text="You will be signed out of this device."
        confirmLabel="Log out"
        onConfirm={onConfirm}
        onCancel={() => {}}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
