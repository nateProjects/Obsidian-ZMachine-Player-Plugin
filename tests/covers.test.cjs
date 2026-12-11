const test = require("node:test");
const assert = require("node:assert");
const { coverUrlFrom, imageExtension, ifdbRecordUrl } = require("./build/session.cjs");

test("cover address comes from the IFDB record, and only on ifdb.org", () => {
  assert.equal(coverUrlFrom({ ifdb: { coverart: { url: "https://ifdb.org/coverart?id=abc&version=49" } } }), "https://ifdb.org/coverart?id=abc&version=49");
  assert.equal(coverUrlFrom({ ifdb: { coverart: { url: "https://evil.example/x.jpg" } } }), undefined);
  assert.equal(coverUrlFrom({ ifdb: {} }), undefined);
  assert.equal(coverUrlFrom(null), undefined);
  assert.equal(ifdbRecordUrl("0dbnusxunq7fw5ro"), "https://ifdb.org/viewgame?id=0dbnusxunq7fw5ro&json");
});

test("pictures are recognised by their first bytes", () => {
  assert.equal(imageExtension(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0])), "png");
  assert.equal(imageExtension(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])), "jpg");
  assert.equal(imageExtension(Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39])), "gif");
  assert.equal(imageExtension(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])), "webp");
  assert.equal(imageExtension(Uint8Array.from([0x3c, 0x68, 0x74, 0x6d, 0x6c])), undefined, "an HTML error page is not a cover");
});
