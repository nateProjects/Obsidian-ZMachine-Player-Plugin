// Builds a Blorb file from Zork I with iFiction metadata and a cover picture, for tests.
const { readFileSync } = require("fs");
const { join } = require("path");

const zcode = readFileSync(join(__dirname, "zork1.z3"));
// The smallest valid PNG: 1x1 transparent pixel.
const png = Buffer.from("89504e470d0a1a0a0000000d4948445200000001000000010806000000" + "1f15c4890000000d49444154789c6360000002000100" + "05fe02fea7356a8b0000000049454e44ae426082", "hex");
const ifiction = `<?xml version="1.0" encoding="UTF-8"?><ifindex version="1.0" xmlns="http://babel.ifarchive.org/protocol/iFiction/"><story><identification><ifid>ZCODE-119-880429</ifid></identification><bibliographic><title>Zork I</title><author>Marc Blank &amp; Dave Lebling</author><headline>An Interactive Fantasy</headline><firstpublished>1980</firstpublished><description>The Great Underground Empire.<br/>Beware the grue.</description></bibliographic></story></ifindex>`;

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.write(type, 0, "latin1");
  head.writeUInt32BE(data.length, 4);
  return Buffer.concat([head, data, data.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0)]);
}

function blorb(cover = png) {
  // Layout: FORM header (12) + RIdx + ZCOD + Pict + IFmd + Fspc. RIdx offsets point at chunk starts.
  const ridxSize = 8 + 4 + 2 * 12;
  const zcodAt = 12 + ridxSize;
  const zcodChunk = chunk("ZCOD", zcode);
  const pictAt = zcodAt + zcodChunk.length;
  const ridx = Buffer.alloc(4 + 2 * 12);
  ridx.writeUInt32BE(2, 0);
  ridx.write("Exec", 4, "latin1"); ridx.writeUInt32BE(0, 8); ridx.writeUInt32BE(zcodAt, 12);
  ridx.write("Pict", 16, "latin1"); ridx.writeUInt32BE(1, 20); ridx.writeUInt32BE(pictAt, 24);
  const fspc = Buffer.alloc(4); fspc.writeUInt32BE(1, 0);
  const body = Buffer.concat([Buffer.from("IFRS"), chunk("RIdx", ridx), zcodChunk, chunk("PNG ", cover), chunk("IFmd", Buffer.from(ifiction)), chunk("Fspc", fspc)]);
  const head = Buffer.alloc(8); head.write("FORM", 0, "latin1"); head.writeUInt32BE(body.length, 4);
  return Buffer.concat([head, body]);
}


module.exports = { blorb, png, zcode };

if (require.main === module) {
  // node tests/fixtures/make-blorb.cjs out.zblorb [cover.png]
  const cover = process.argv[3] ? readFileSync(process.argv[3]) : png;
  require("fs").writeFileSync(process.argv[2], blorb(cover));
}
