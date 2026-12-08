// Boost-X entry for make.fun bounty boost-x-daily-20261207-2000 (Node 22,
// standard library only). The entry itself is four quote posts on X, all from
// @adzinsyariif, each quoting a different @makefunai pool post; their
// addresses live in POSTS.json at this repository's root. This program's only
// job is to hand that list to the grader: it reads POSTS.json from the bot
// directory, normalises every address to its canonical form, and writes the
// result into the output directory, then exits 0. Nothing it writes is
// scored — the house reads POSTS.json from the repository and the posts
// themselves from X.
//
// Outside the grader's container the two directories come from the
// environment:
//   MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`boost-x-1207: ${message}`);
  process.exit(1);
}

// X share links can carry tracking suffixes (?a=...&s=20). Parse each address
// properly and hand in the canonical form, so the list the house reads is
// exactly https://x.com/<handle>/status/<id> for every post.
function canonicalPostAddress(value: unknown): string {
  if (typeof value !== 'string') fail(`post address is not a string: ${String(value)}`);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    fail(`not a URL: ${value}`);
  }
  // X also serves post links as /i/web/status/<id>; read those too.
  const webMatch = /^\/i\/web\/status\/(\d+)$/.exec(url.pathname);
  if (webMatch) {
    if (url.protocol !== 'https:' || (url.hostname !== 'x.com' && url.hostname !== 'twitter.com')) {
      fail(`not an X post address: ${value}`);
    }
    return `https://x.com/adzinsyariif/status/${webMatch[1]}`;
  }
  const match = /^\/([^/]+)\/status\/(\d+)$/.exec(url.pathname);
  if (url.protocol !== 'https:' || (url.hostname !== 'x.com' && url.hostname !== 'twitter.com') || !match) {
    fail(`not an X post address: ${value}`);
  }
  return `https://x.com/${match[1]}/status/${match[2]}`;
}

let raw: string;
try {
  raw = readFileSync(join(botDir, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`could not read ${join(botDir, 'POSTS.json')}: ${(err as Error).message}`);
}

let data: unknown;
try {
  data = JSON.parse(raw);
} catch {
  fail('POSTS.json is not valid JSON');
}

if (typeof data !== 'object' || data === null || !('posts' in data)) {
  fail('expected an object with a "posts" list');
}
const posts = (data as { posts: unknown }).posts;
if (!Array.isArray(posts) || posts.length === 0 || posts.length > 4) {
  fail('"posts" must list between 1 and 4 post addresses');
}

const canonical = posts.map(canonicalPostAddress);
if (new Set(canonical).size !== canonical.length) {
  fail('the same post address appears more than once in "posts"');
}

// The house refuses an entry that names a post from another account, so make
// sure every address belongs to the one X account that made the posts.
for (const address of canonical) {
  if (!address.startsWith('https://x.com/adzinsyariif/status/')) {
    fail(`post is not from @adzinsyariif: ${address}`);
  }
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, 'POSTS.json'), JSON.stringify({ posts: canonical }) + '\n');
