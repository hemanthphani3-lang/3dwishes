import { Hono } from 'hono';
import {
  createServiceRoleSupabaseClient,
  createPublicServerSupabaseClient,
  resolveServerSupabaseEnv,
} from '../lib/supabase';
import type { AuthVariables } from '../middleware/auth';

export const livekitRoutes = new Hono<{ Variables: AuthVariables }>();

/**
 * Mint WebRTC / LiveKit room voice token for an experience.
 * Opt-in proximity audio allows authenticated users and guests to speak within the 3D space.
 */
livekitRoutes.get('/api/v1/experiences/:id/voice/token', async (c) => {
  const experienceId = c.req.param('id');
  const user = c.get('user');
  const guestName = c.req.query('guestName') || 'Gallery Visitor';

  let voiceEnabled = true;

  // Verify experience exists and voice is enabled if database is connected
  try {
    const env = resolveServerSupabaseEnv();
    if (env) {
      const supabase = env.serviceRoleKey
        ? createServiceRoleSupabaseClient(env)
        : createPublicServerSupabaseClient(env);

      const { data: experience } = await supabase
        .from('experiences')
        .select('id, title, voice_enabled, status')
        .eq('id', experienceId)
        .single();

      if (experience) {
        voiceEnabled = experience.voice_enabled ?? true;
      }
    }
  } catch (dbErr) {
    console.warn('Could not query database for voice settings, defaulting to enabled:', dbErr);
  }

  const roomName = `experience_${experienceId}`;
  const identity = user?.id || `guest_${Math.random().toString(36).substring(2, 10)}`;
  const participantName =
    user?.user_metadata?.display_name ||
    user?.user_metadata?.full_name ||
    user?.email ||
    guestName;

  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const livekitUrl = process.env.LIVEKIT_URL || 'ws://localhost:7880';

  let token = `dev_voice_token_${identity}_${Date.now()}`;

  // If LiveKit credentials are configured, sign an authentic LiveKit JWT
  if (apiKey && apiSecret) {
    try {
      const header = { alg: 'HS256', typ: 'JWT' };
      const now = Math.floor(Date.now() / 1000);
      const payload = {
        iss: apiKey,
        sub: identity,
        nbf: now,
        exp: now + 6 * 3600, // 6 hour validity
        name: participantName,
        video: {
          room: roomName,
          roomJoin: true,
          canPublish: true,
          canSubscribe: true,
          canPublishData: true,
        },
      };

      const b64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
      const b64Payload = Buffer.from(JSON.stringify(payload)).toString('base64url');
      const dataToSign = `${b64Header}.${b64Payload}`;

      const { createHmac } = await import('node:crypto');
      const signature = createHmac('sha256', apiSecret)
        .update(dataToSign)
        .digest('base64url');

      token = `${dataToSign}.${signature}`;
    } catch (jwtErr) {
      console.warn('Failed to sign LiveKit JWT, falling back to development token:', jwtErr);
    }
  }

  return c.json({
    success: true,
    data: {
      token,
      url: livekitUrl,
      room: roomName,
      identity,
      participantName,
      voiceEnabled,
    },
  });
});
