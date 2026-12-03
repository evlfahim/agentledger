#!/usr/bin/env node
import { coreVersion } from '@agentledger/core';

const args = process.argv.slice(2);
if (args.includes('--version') || args.includes('-v')) {
  console.log(coreVersion());
  process.exit(0);
}
console.log('agentledger', coreVersion(), '- CLI scaffold (commands coming in later steps)');
