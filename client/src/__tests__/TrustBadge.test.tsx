import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TrustBadge } from '../components/TrustBadge';

describe('TrustBadge', () => {
  it('renders honest label and opens explanation popover detailing limits', () => {
    render(<TrustBadge kind="company" status="company_details_reviewed" />);

    const trigger = screen.getByRole('button', { name: /company details reviewed/i });
    expect(trigger).toBeInTheDocument();

    fireEvent.click(trigger);

    expect(screen.getByRole('dialog', { name: /verification explanation/i })).toBeInTheDocument();
    expect(screen.getByText(/what this means:/i)).toBeInTheDocument();
    expect(screen.getByText(/what it does not guarantee:/i)).toBeInTheDocument();
  });
});
