import { describe, it, expect } from 'vitest';
import { colors, typography, shadows, radii } from '../index';

describe('Design System Tokens', () => {
  it('exports complete ivory architectural palette', () => {
    expect(colors.ivory[50]).toBe('#FDFBF7');
    expect(colors.ivory[900]).toBe('#2C2219');
    expect(colors.accent.bronze).toBe('#8C6239');
    expect(colors.accent.brass).toBe('#C8A97E');
  });

  it('exports semantic fonts including serif display and sans body', () => {
    expect(typography.fontFamily.serif).toContain('"Playfair Display"');
    expect(typography.fontFamily.sans).toContain('"Inter"');
  });

  it('exports restrained shadows suitable for museum framing', () => {
    expect(shadows.soft).toBeDefined();
    expect(shadows.frame).toContain('inset');
  });

  it('exports consistent border radius tokens', () => {
    expect(radii.none).toBe('0px');
    expect(radii.full).toBe('9999px');
  });
});
