import assert from 'node:assert/strict';
import test from 'node:test';
import { documentType, maxBytes, needsRegistration, rules } from '../src/login/registrationRules.ts';

test('Password rules include Turkish letters and require length, case and digits', () => {
  const ok = value => rules.every(rule => rule.check(value));
  for (const value of ['Ab1', 'sadece123', 'BÜYÜK123', 'SayıEksik']) assert.equal(ok(value), false);
  assert.ok(ok('İstanbul7'));
});

test('Document signature and size checks reject invalid data before upload', () => {
  assert.equal(documentType(Uint8Array.of(37,80,68,70,45)).ext, 'pdf');
  assert.equal(documentType(Uint8Array.of(255,216,255)).ext, 'jpg');
  assert.equal(documentType(Uint8Array.of(137,80,78,71,13,10,26,10)).ext, 'png');
  assert.equal(documentType(new Uint8Array()), null);
  const large = new Uint8Array(maxBytes + 1);
  large.set([255,216,255]);
  assert.equal(documentType(large), null);
  assert.equal(documentType(large.subarray(0, maxBytes)).ext, 'jpg');
});

test('Only unfinished registrations and first-time Google users need onboarding', () => {
  const user = { app_metadata: {provider:'email'}, user_metadata: {} };
  assert.equal(needsRegistration(user), false);
  assert.equal(needsRegistration({...user, app_metadata:{provider:'google'}}), true);
  for (const registration_kind of ['member','business']) {
    const account = {...user, user_metadata: {registration_kind}};
    assert.equal(needsRegistration(account), true);
    assert.equal(needsRegistration({...account, is_anonymous:true}), false);
    assert.equal(needsRegistration({...user, user_metadata:{registration_kind, onboarding_complete:true}}), false);
  }
});
