import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';

const db = vi.hoisted(() => ({ failLoads: true }));

vi.mock('../storage/db', async (importOriginal) => {
  const real = await importOriginal<typeof import('../storage/db')>();
  return {
    ...real,
    loadSettings: vi.fn(() => (db.failLoads ? Promise.reject(new Error('storage blocked')) : real.loadSettings())),
  };
});

describe('when saved progress cannot be read', () => {
  it('says so in both languages and offers a retry that works', async () => {
    render(<App />);
    expect(await screen.findByText(/Your progress couldn't be loaded/)).toBeInTheDocument();
    expect(screen.getByText(/无法读取你的学习进度/)).toBeInTheDocument();

    db.failLoads = false;
    fireEvent.click(screen.getByRole('button', { name: /Try again/ }));
    expect(await screen.findByRole('button', { name: /简体中文/ })).toBeInTheDocument();
  });
});
