#!/usr/bin/env node
// Copy the framework-neutral stylesheet sources into dist/style so the
// published `./style` and `./style/*` exports resolve. tsc does not emit CSS.
import { cpSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'style');
const to = join(root, 'dist', 'style');

mkdirSync(to, { recursive: true });
cpSync(from, to, { recursive: true });
console.info('copied style/ -> dist/style/');
