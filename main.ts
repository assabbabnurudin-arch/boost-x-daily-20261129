// Boost make.fun's newest posts on X — entry validator.
// Reads POSTS.json, checks the four quote posts, and prints a summary.
// Node 22, stdlib only, deterministic: no network, no clock, no randomness.
import { readFileSync } from "node:fs";

type Post = {
  n: number;
  url: string;
  quotes: string;
  note: string;
};

type PostsFile = {
  competition: string;
  account: string;
  playCode: string;
  posts: Post[];
};

const EXPECTED_ACCOUNT = "muhammad_nurud";
const EXPECTED_QUOTED_ACCOUNT = "makefunai";

function fail(message: string): never {
  console.error(`FAIL: ${message}`);
  process.exit(1);
}

function main(): void {
  const data = JSON.parse(readFileSync("POSTS.json", "utf8")) as PostsFile;

  if (data.competition !== "boost-x-daily-20261129-0000") {
    fail(`unexpected competition ${data.competition}`);
  }
  if (data.posts.length !== 4) {
    fail(`expected 4 posts, found ${data.posts.length}`);
  }

  for (const post of data.posts) {
    const url = new URL(post.url);
    if (url.hostname !== "x.com" || !url.pathname.startsWith(`/${EXPECTED_ACCOUNT}/status/`)) {
      fail(`post ${post.n} is not an @${EXPECTED_ACCOUNT} status: ${post.url}`);
    }
    const target = new URL(post.quotes);
    if (target.hostname !== "x.com" || !target.pathname.startsWith(`/${EXPECTED_QUOTED_ACCOUNT}/status/`)) {
      fail(`post ${post.n} does not quote @${EXPECTED_QUOTED_ACCOUNT}: ${post.quotes}`);
    }
    if (post.url === post.quotes) {
      fail(`post ${post.n} quotes itself`);
    }
  }

  const seen = new Set(data.posts.map((p) => p.url));
  if (seen.size !== data.posts.length) {
    fail("duplicate post URLs");
  }

  const seenTargets = new Set(data.posts.map((p) => p.quotes));
  if (seenTargets.size !== data.posts.length) {
    fail("two posts quote the same make.fun post");
  }

  if (!/^makefun-[a-z]+-[a-z]+-[a-z]+$/.test(data.playCode)) {
    fail(`play code has an unexpected format: ${data.playCode}`);
  }

  console.log(`Boost X daily 20261129 — ${data.posts.length} quote posts by @${data.account}`);
  console.log(`Play code: ${data.playCode}`);
  for (const post of data.posts) {
    console.log(`#${post.n} ${post.note}: ${post.url} (quotes ${post.quotes})`);
  }
  console.log("All checks pass.");
}

main();
