import { describe, it, expect } from 'vitest';
import { coreVersion } from '@agentledger/core';
import { webVersion } from '@agentledger/web';

describe('workspace scaffold', () => {
  it('core package exports a version', () => {
    expect(coreVersion()).toMatch(/^\d+\.\d+\.\d+$/);
  });
  it('web package exports a version', () => {
    expect(webVersion()).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
