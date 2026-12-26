import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Icon } from '@/components/ui/Icon';
import { Badge } from '@/components/ui/Badge';
import { StatusTag, PriorityTag, StatusDot, HttpTag, MethodTag } from '@/components/ui/StatusTag';
import { Alert, EmptyState } from '@/components/ui/Feedback';
import { JsonViewer, ResponseViewer } from '@/components/console/JsonViewer';

describe('Icon', () => {
  it('renders a known icon as an svg', () => {
    const { container } = render(<Icon name="shield" />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('renders nothing for an unknown icon name', () => {
    const { container } = render(<Icon name="does-not-exist" />);
    expect(container.querySelector('svg')).toBeNull();
  });
});

describe('Badge', () => {
  it('renders its label', () => {
    render(<Badge tone="success">Online</Badge>);
    expect(screen.getByText('Online')).toBeInTheDocument();
  });
});

describe('status tags pair icon + text (never colour alone)', () => {
  it('renders task status labels', () => {
    render(
      <>
        <StatusTag status="todo" />
        <StatusTag status="in_progress" />
        <StatusTag status="done" />
      </>
    );
    expect(screen.getByText('To do')).toBeInTheDocument();
    expect(screen.getByText('In progress')).toBeInTheDocument();
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it('renders priority labels', () => {
    render(<PriorityTag priority="high" />);
    expect(screen.getByText('High')).toBeInTheDocument();
  });

  it('renders the connection status with a label', () => {
    render(<StatusDot status="offline" />);
    expect(screen.getByText('Offline')).toBeInTheDocument();
  });
});

describe('http + method tags', () => {
  it('shows the numeric status code', () => {
    render(<HttpTag status={404} />);
    expect(screen.getByText('404')).toBeInTheDocument();
  });

  it('shows ERR for failed requests', () => {
    render(<HttpTag status="ERR" />);
    expect(screen.getByText('ERR')).toBeInTheDocument();
  });

  it('shows the HTTP method', () => {
    render(<MethodTag method="GET" />);
    expect(screen.getByText('GET')).toBeInTheDocument();
  });
});

describe('Alert + EmptyState', () => {
  it('renders an error alert with its message', () => {
    render(<Alert kind="error">Something broke</Alert>);
    expect(screen.getByText('Something broke')).toBeInTheDocument();
  });

  it('renders an empty state with title and text', () => {
    render(<EmptyState title="No tasks yet" text="Create your first task." />);
    expect(screen.getByText('No tasks yet')).toBeInTheDocument();
    expect(screen.getByText('Create your first task.')).toBeInTheDocument();
  });
});

describe('JsonViewer', () => {
  it('pretty-prints JSON objects', () => {
    const { container } = render(<JsonViewer data={{ status: 'ok', count: 3 }} raw="" />);
    const text = container.textContent ?? '';
    expect(text).toContain('"status"');
    expect(text).toContain('"ok"');
    expect(text).toContain('3');
  });

  it('renders plain-text payloads verbatim', () => {
    const { container } = render(<JsonViewer data={'line one\nline two'} raw="" />);
    expect(container.textContent).toContain('line one');
    expect(container.textContent).toContain('line two');
  });

  it('shows the placeholder when there is no response', () => {
    render(<ResponseViewer record={null} />);
    expect(screen.getByText(/No request made yet/)).toBeInTheDocument();
  });
});
