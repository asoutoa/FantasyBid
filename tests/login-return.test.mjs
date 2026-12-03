import test from 'node:test';
import assert from 'node:assert/strict';
import { accountHref, loginDestination } from '../lib/login-return.ts';

test('returns to an auction shared with a guest after sign-in', () => {
  const auction = '/subasta/00000000-0000-4000-8000-000000000075';
  const query = new URL(accountHref(auction), 'https://fantasybid.example').search;
  assert.equal(loginDestination(query), auction);
});

test('returns from account to the personal auction list', () => {
  const query = new URL(accountHref('/mis-subastas'), 'https://fantasybid.example').search;
  assert.equal(loginDestination(query), '/mis-subastas');
});

test('falls back to the market for missing or unrecognised destinations', () => {
  assert.equal(loginDestination(''), '/');
  for (const destination of ['/otra-pagina', 'https://example.test', '/subasta/invalida']) {
    assert.equal(loginDestination('?' + new URLSearchParams({ volver: destination })), '/');
    assert.equal(accountHref(destination), '/cuenta');
  }
});
