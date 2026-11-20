import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";

import {
  createTokenManager,
  sanitizeString,
  writeJsonAtomic,
  type AtomicFileOps,
} from "../server-core.ts";

describe("sanitizeString — trust boundary", () => {
  it("strips HTML, JS protocol and inline handlers, then trims", () => {
    const dirty = '  <b onclick="steal()">hello</b> javascript:alert(1)  ';
    assert.equal(sanitizeString(dirty), "hello alert(1)");
  });

  it("enforces the caller's length limit and rejects non-strings", () => {
    assert.equal(sanitizeString("abcdef", 3), "abc");
    assert.equal(sanitizeString(42 as unknown as string), "");
  });
});

describe("JWT helpers — authentication", () => {
  const tokens = createTokenManager("test-secret", "7d");

  it("round-trips a user id with the configured secret", () => {
    const token = tokens.generateToken("user-123");
    assert.equal(tokens.verifyToken(token)?.userId, "user-123");
  });

  it("rejects tampered tokens and tokens signed with another secret", () => {
    const foreign = createTokenManager("another-secret", "7d").generateToken("u");
    assert.equal(tokens.verifyToken(`${foreign}tampered`), null);
    assert.equal(tokens.verifyToken(foreign), null);
    assert.equal(tokens.verifyToken("not-a-jwt"), null);
  });

  it("rejects expired tokens", () => {
    const expired = createTokenManager("test-secret", "-1s").generateToken("u");
    assert.equal(tokens.verifyToken(expired), null);
  });
});

describe("writeJsonAtomic — data-loss guard", () => {
  let dir: string;
  let file: string;

  before(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "connectify-atomic-"));
    file = path.join(dir, "db.json");
  });

  after(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("replaces the document and leaves no temp file behind", () => {
    writeJsonAtomic(file, { users: ["a"] });
    writeJsonAtomic(file, { users: ["a", "b"] });

    assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf-8")), {
      users: ["a", "b"],
    });
    assert.equal(fs.existsSync(`${file}.tmp`), false);
  });

  it("leaves the original file untouched when rename fails", () => {
    writeJsonAtomic(file, { users: ["original"] });
    const failingRename: AtomicFileOps = {
      writeFileSync: fs.writeFileSync,
      renameSync: () => {
        throw new Error("simulated crash before rename");
      },
    };

    assert.throws(() => writeJsonAtomic(file, { users: ["new"] }, failingRename));
    assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf-8")), {
      users: ["original"],
    });
  });
});
