import { customAlphabet } from 'nanoid';
import { COLLECTION_TOKEN_PREFIX } from '@agent-qa/core';

const createTokenPart = customAlphabet('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-', 32);

export function createCollectionToken() {
  return `${COLLECTION_TOKEN_PREFIX}${createTokenPart()}`;
}
