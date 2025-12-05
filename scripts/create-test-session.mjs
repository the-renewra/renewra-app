#!/usr/bin/env node
import 'dotenv/config';

const userId = process.argv[2];
const durationMinutes = Number(process.argv[3] || 60);

if (!userId) {
  console.error('Usage: node scripts/create-test-session.mjs <user_id> [durationMinutes]');
  process.exit(1);
}

const secret = process.env.CLERK_SECRET_KEY;
if (!secret) {
  console.error('Missing CLERK_SECRET_KEY in environment. Check your .env/.backend.env files.');
  process.exit(1);
}

const expiresInSeconds = Math.max(60, Math.min(durationMinutes * 60, 24 * 60 * 60));

(async () => {
  try {
    const response = await fetch('https://api.clerk.com/v1/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        user_id: userId,
        expires_in_seconds: expiresInSeconds,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Clerk API error ${response.status}: ${errorBody}`);
    }

    const session = await response.json();

    const tokenRes = await fetch(`https://api.clerk.com/v1/sessions/${session.id}/tokens`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
    });

    if (!tokenRes.ok) {
      const tokenErr = await tokenRes.text();
      throw new Error(`Unable to mint session token (${tokenRes.status}): ${tokenErr}`);
    }

    const tokenPayload = await tokenRes.json();
    const token = tokenPayload?.jwt;
    if (!token) {
      console.error('Token endpoint returned unexpected response:', JSON.stringify(tokenPayload, null, 2));
      process.exit(1);
    }

    const cookie = `__session=${token}`;
    console.log('Session created successfully.');
    console.log('Set this env var before running Cypress:');
    console.log(`CLERK_TEST_SESSION_COOKIE="${cookie}"`);
  } catch (error) {
    console.error('Unable to create session:', error?.response?.data || error);
    process.exit(1);
  }
})();
