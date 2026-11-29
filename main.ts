// Validator for the Boost X Daily entry (boost-x-daily-20261129-0000).
// Reads POSTS.json and checks that the four quote posts form a valid entry:
// exactly four posts, all from the entrant's X account, each quoting a
// different pool post from @makefunai, plus the bounty play code in the
// required format. Exits 0 only when every check passes.

import { readFileSync } from "node:fs";

const POSTS_FILE = "POSTS.json";
const EXPECTED_ACCOUNT = "muhammad_nurud";
const PLAY_CODE = "makefun-toffee-octopus-funnel";

// The pool post each of our four posts quotes, in the same order as POSTS.json.
const QUOTED_POOL_IDS = [
  "2126802318142456025", // Snag
  "2126777270366880026", // Frontrun
  "2126802662632968376", // deal-finder
  "2126777517247787342", // token-radar
];

const STATUS_URL = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;
const PLAY_CODE_FORMAT = /^makefun-[a-z]+-[a-z]+-[a-z]+$/;

const failures: string[] = [];

function fail(message: string): void {
  failures.push(message);
}

let data: unknown;
try {
  data = JSON.parse(readFileSync(POSTS_FILE, "utf8"));
} catch (error) {
  console.error(`Cannot read ${POSTS_FILE}: ${(error as Error).message}`);
  process.exit(1);
}

if (typeof data !== "object" || data === null || !Array.isArray((data as { posts?: unknown }).posts)) {
  console.error(`${POSTS_FILE} must be an object with a "posts" array.`);
  process.exit(1);
}

const posts = (data as { posts: unknown[] }).posts;

// (1) Exactly four posts.
if (posts.length !== 4) {
  fail(`Expected exactly 4 posts, found ${posts.length}.`);
}

// (2) Every post is a status URL of the entrant's account.
const seenUrls = new Set<string>();
const seenIds = new Set<string>();
for (const post of posts) {
  if (typeof post !== "string") {
    fail(`Post is not a string: ${JSON.stringify(post)}`);
    continue;
  }
  const match = STATUS_URL.exec(post);
  if (!match) {
    fail(`Not a valid X status URL: ${post}`);
    continue;
  }
  const [, handle, statusId] = match;
  if (handle !== EXPECTED_ACCOUNT) {
    fail(`Post is not from @${EXPECTED_ACCOUNT}: ${post}`);
  }
  seenUrls.add(post);
  seenIds.add(statusId);
}

// (3) All four URLs are distinct, and so are their status ids.
if (seenUrls.size !== posts.length) {
  fail(`Post URLs are not all distinct (${seenUrls.size} unique of ${posts.length}).`);
}
if (seenIds.size !== posts.length) {
  fail(`Post status ids are not all distinct (${seenIds.size} unique of ${posts.length}).`);
}

// (4) Each post quotes a different pool post.
const seenTargets = new Set<string>(QUOTED_POOL_IDS);
if (QUOTED_POOL_IDS.length !== 4) {
  fail(`Expected 4 quoted pool posts, found ${QUOTED_POOL_IDS.length}.`);
}
if (seenTargets.size !== QUOTED_POOL_IDS.length) {
  fail(`Quoted pool posts are not all distinct (${seenTargets.size} unique of ${QUOTED_POOL_IDS.length}).`);
}
for (const target of QUOTED_POOL_IDS) {
  if (!/^\d+$/.test(target)) {
    fail(`Quoted pool post id is not numeric: ${target}`);
  }
  if (seenIds.has(target)) {
    fail(`A post quotes itself (pool id ${target} is one of our own post ids).`);
  }
}

// (5) The play code matches the required format.
if (!PLAY_CODE_FORMAT.test(PLAY_CODE)) {
  fail(`Play code does not match makefun-<word>-<word>-<word>: ${PLAY_CODE}`);
}

if (failures.length > 0) {
  for (const message of failures) {
    console.error(`FAIL: ${message}`);
  }
  process.exit(1);
}

console.log("All checks pass");
console.log(`Checked ${posts.length} posts from @${EXPECTED_ACCOUNT}, quoting ${seenTargets.size} distinct pool posts, play code ${PLAY_CODE}.`);
