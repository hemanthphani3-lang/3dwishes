import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { VisitorJoinModal } from '../features/visitor/VisitorJoinModal';
import { queueJump, consumeJump, setMoveAxis, resetEngineInput, engineInput } from '../features/engine/input/inputState';
import { computeMovementVelocity } from '../features/engine/physics/math';
import { PlayerInterpolator } from '../features/multiplayer/PlayerInterpolation';

describe('Visitor Welcome Onboarding & Movement Systems', () => {
  beforeEach(() => {
    sessionStorage.clear();
    resetEngineInput();
    vi.clearAllMocks();
  });

  describe('VisitorJoinModal Component', () => {
    it('renders the welcome dialog with display name input and male/female VRM cards', () => {
      render(
        <VisitorJoinModal
          isOpen={true}
          experienceTitle="Florence Solstice Gallery"
          initialName="Alex Traveler"
          onJoin={() => {}}
        />
      );

      expect(screen.getByText('Join Exhibition')).toBeInTheDocument();
      expect(screen.getByText('Florence Solstice Gallery')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Alex Traveler')).toBeInTheDocument();
      expect(screen.getByText('Male')).toBeInTheDocument();
      expect(screen.getByText('Female')).toBeInTheDocument();
    });

    it('defaults to Male VRM avatar configuration on submit', () => {
      const handleJoin = vi.fn();
      render(
        <VisitorJoinModal
          isOpen={true}
          experienceTitle="Memory Sanctuary"
          initialName="Max"
          initialGender="male"
          onJoin={handleJoin}
        />
      );

      const submitButton = screen.getByRole('button', { name: /enter gallery/i });
      fireEvent.click(submitButton);

      expect(handleJoin).toHaveBeenCalledTimes(1);
      const callData = handleJoin.mock.calls[0]![0];
      expect(callData.displayName).toBe('Max');
      expect(callData.gender).toBe('male');
      expect(callData.avatarConfig.preset).toBe('avatar-vrm-male');
      expect(callData.avatarConfig.vrmUrl).toBe('/avatars/male_avatar.vrm');
      expect(sessionStorage.getItem('visitor_profile_completed')).toBe('true');
      expect(sessionStorage.getItem('visitor_gender')).toBe('male');
    });

    it('switches to Female VRM avatar when Female card is clicked', () => {
      const handleJoin = vi.fn();
      render(
        <VisitorJoinModal
          isOpen={true}
          experienceTitle="Memory Sanctuary"
          initialName="Elena"
          initialGender="male"
          onJoin={handleJoin}
        />
      );

      // Select Female card
      const femaleButton = screen.getByRole('button', { name: /female/i });
      fireEvent.click(femaleButton);

      const submitButton = screen.getByRole('button', { name: /enter gallery/i });
      fireEvent.click(submitButton);

      expect(handleJoin).toHaveBeenCalledTimes(1);
      const callData = handleJoin.mock.calls[0]![0];
      expect(callData.displayName).toBe('Elena');
      expect(callData.gender).toBe('female');
      expect(callData.avatarConfig.preset).toBe('avatar-vrm-female');
      expect(callData.avatarConfig.vrmUrl).toBe('/avatars/female_avatar.vrm');
      expect(sessionStorage.getItem('visitor_gender')).toBe('female');
      expect(sessionStorage.getItem('visitor_name')).toBe('Elena');
    });
  });

  describe('Jump While Walking Physics & Input Responsiveness', () => {
    it('queues jump input while moving along horizontal axes', () => {
      // Simulate WASD forward movement
      setMoveAxis(0, 1);
      expect(engineInput.moveY).toBe(1);

      // Verify velocity computation gives forward speed
      const vel = computeMovementVelocity(engineInput.moveX, engineInput.moveY, 0, 4.5);
      expect(vel.vz).toBe(-4.5);

      // Player presses space while moving
      queueJump();
      expect(engineInput.jumpQueued).toBe(true);

      // Physics loop consumes jump without zeroing forward velocity
      const jumped = consumeJump();
      expect(jumped).toBe(true);
      expect(engineInput.jumpQueued).toBe(false);
      expect(engineInput.moveY).toBe(1); // Moving state maintained
    });
  });

  describe('Multiplayer Remote Player Interpolation', () => {
    it('smoothly interpolates remote player position and shortest angular rotation without 360-degree spins', () => {
      const interpolator = new PlayerInterpolator([0, 0, 0], [0, 0, 0]);

      // Push target snapshot on other side of branch cut (-3.0 rad to +3.0 rad)
      interpolator.pushSnapshot([1.5, 0, -2.0], [0, -3.1, 0]);

      // Update 1 frame at 60fps (16ms)
      const res = interpolator.update(0.016, 12);
      expect(res.position[0]).toBeGreaterThan(0);
      expect(res.position[2]).toBeLessThan(0);

      // Angular diff should take shortest arc, not spin 360 degrees
      expect(Math.abs(res.rotation[1])).toBeLessThanOrEqual(Math.PI);
    });
  });
});
