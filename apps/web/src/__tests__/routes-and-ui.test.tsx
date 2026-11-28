import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { DEFAULT_AVATAR_CONFIG } from '@experience-platform/validation';
import { AppRoutes } from '../router';
import { useAuthStore } from '../stores/useAuthStore';
import { Button, Dialog, Input } from '../components/ui';
import { AvatarPresetEditor } from '../components/profile/AvatarPresetEditor';

function renderWithRouter(initialEntries: string[]) {
  const testQueryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={testQueryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('M1 Route Guards & Protected Navigation', () => {
  beforeEach(() => {
    useAuthStore.setState({
      session: null,
      user: null,
      profile: null,
      isInitialized: true,
      isLoading: false,
      error: null,
    });
  });

  it('shows verification spinner while auth session is initializing', () => {
    useAuthStore.setState({ isInitialized: false, isLoading: true });
    renderWithRouter(['/dashboard']);
    expect(screen.getByRole('status')).toHaveTextContent(/verifying your session/i);
  });

  it('redirects unauthenticated users from /dashboard to /login', () => {
    renderWithRouter(['/dashboard']);
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('redirects unauthenticated users from /templates to /login', () => {
    renderWithRouter(['/templates']);
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('redirects unauthenticated users from /profile to /login', () => {
    renderWithRouter(['/profile']);
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('redirects authenticated users without a profile to /onboarding', () => {
    useAuthStore.setState({
      user: { id: 'user-1', email: 'test@example.com' } as User,
      profile: null,
      isInitialized: true,
      isLoading: false,
    });

    renderWithRouter(['/dashboard']);
    expect(screen.getByRole('heading', { name: /complete your profile/i })).toBeInTheDocument();
  });

  it('allows authenticated users with a profile into /dashboard', () => {
    useAuthStore.setState({
      user: { id: 'user-1', email: 'test@example.com' } as User,
      profile: {
        id: 'user-1',
        displayName: 'Elena Vance',
        avatarConfig: DEFAULT_AVATAR_CONFIG,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      isInitialized: true,
      isLoading: false,
    });

    renderWithRouter(['/dashboard']);
    expect(screen.getByRole('heading', { name: /welcome, elena vance/i })).toBeInTheDocument();
  });

  it('renders 404 page for unknown routes', () => {
    renderWithRouter(['/non-existent-gallery']);
    expect(screen.getByRole('heading', { name: /room not found/i })).toBeInTheDocument();
  });
});

describe('M1 Auth Form Validation', () => {
  it('shows inline validation errors on LoginPage when fields are empty', () => {
    renderWithRouter(['/login']);
    const submitBtn = screen.getByRole('button', { name: /sign in/i });
    fireEvent.click(submitBtn);
    expect(screen.getByText(/invalid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
  });

  it('shows inline validation errors on RegisterPage for short name and weak password', () => {
    renderWithRouter(['/register']);
    fireEvent.change(screen.getByLabelText(/display name/i), { target: { value: 'A' } });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'valid@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'weak' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText(/display name must be at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
  });

  it('validates email on ForgotPasswordPage', () => {
    renderWithRouter(['/forgot-password']);
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'bad-email' } });
    fireEvent.click(screen.getByRole('button', { name: /send recovery link/i }));
    expect(screen.getByText(/invalid email address/i)).toBeInTheDocument();
  });
});

describe('M1 Design System UI & Avatar Components', () => {
  it('renders Button loading state cleanly and disables interaction', () => {
    render(<Button isLoading>Saving</Button>);
    const btn = screen.getByRole('button', { name: /saving/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
  });

  it('links Input label and accessible error message', () => {
    render(<Input label="Museum Title" error="Title is required" />);
    const input = screen.getByLabelText(/museum title/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
  });

  it('closes Dialog when Escape key is pressed', () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Confirm Action">
        <p>Dialog body</p>
      </Dialog>
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('updates preset selection in AvatarPresetEditor', () => {
    const onChange = vi.fn();
    render(<AvatarPresetEditor value={DEFAULT_AVATAR_CONFIG} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /botanical explorer/i }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ preset: 'avatar-botanical-stroller' })
    );
  });

  it('selects VRM male and female avatar presets in AvatarPresetEditor', () => {
    const onChange = vi.fn();
    render(<AvatarPresetEditor value={DEFAULT_AVATAR_CONFIG} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: /vrm male/i }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        preset: 'avatar-vrm-male',
        vrmUrl: '/avatars/male_avatar.vrm',
        gender: 'male',
      })
    );

    fireEvent.click(screen.getByRole('button', { name: /vrm female/i }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        preset: 'avatar-vrm-female',
        vrmUrl: '/avatars/female_avatar.vrm',
        gender: 'female',
      })
    );
  });
});
