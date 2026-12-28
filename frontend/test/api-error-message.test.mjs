import assert from 'node:assert/strict';
import test from 'node:test';
import { errorMessage } from '../src/services/api-error-message.ts';

test('shows the backend authentication error instead of a generic 401', () => {
  assert.equal(errorMessage({ statusCode: 401, message: { message: 'Invalid email or password.', error: 'Unauthorized', statusCode: 401 } }, 401), 'Invalid email or password.');
});

test('handles nested validation errors and unknown responses', () => {
  assert.equal(errorMessage({ message: { message: ['Email is required', 'Password is required'] } }, 400), 'Email is required Password is required');
  assert.equal(errorMessage({ message: {} }, 500), 'The request failed (500).');
});
