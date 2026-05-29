import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { BookingCalendar } from '../src/components/upio/BookingCalendar';

describe('BookingCalendar', () => {
  it('renders a KPI strip and shows empty state when no bookings', () => {
    render(<BookingCalendar bookings={[]} onChanged={() => {}} editable={false} /> as any);

    expect(screen.getByText('Total')).toBeTruthy();
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(1);
  });
});
