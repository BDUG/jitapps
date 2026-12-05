'use strict';

const path = require('node:path');
const { run } = require('../test/installed-flow-config.cjs');

const vsix = process.env.VSCODE_VSIX || path.resolve(__dirname, '../rabbithole-linux-x64-0.30.0.vsix');
run({ executable: process.env.VSCODE_EXECUTABLE, cli: process.env.VSCODE_CLI, vsix: path.resolve(vsix) })
  .catch((error) => { console.error(error); process.exitCode = 1; });
