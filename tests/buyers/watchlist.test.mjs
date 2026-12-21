import assert from "node:assert/strict"; import test from "node:test";
import { extractYouTubeChannelId, validateWatchlistEntry, parseYouTubeRss,
  scoreBuyerSignals, buildBuyerLead, generateBuyerOutreach } from "../../lib/buyers/watchlist.mjs";
const RSS = `<?xml version="1.0"?><feed><title>Test Artist</title>
<entry><title>New Song | Official Lyric Video</title><link href="https://www.youtube.com/watch?v=abc"/><published>2026-12-18T00:00:00Z</published><yt:videoId>abc</yt:videoId></entry>
<entry><title>Acoustic Cover &amp; Live Session</title><link href="https://www.youtube.com/watch?v=def"/><published>2026-12-10T00:00:00Z</published><yt:videoId>def</yt:videoId></entry>
<entry><title>Bad link</title><link href="https://evil.example/x"/><published>2026-12-01T00:00:00Z</published></entry></feed>`;
test("extracts channel id only from channel URLs", () => {
  assert.equal(extractYouTubeChannelId("https://www.youtube.com/channel/UC1234567890abcdefghij"), "UC1234567890abcdefghij");
  assert.equal(extractYouTubeChannelId("https://www.youtube.com/@somehandle"), null);
});
test("validates entries, rejects non-https", () => {
  assert.equal(validateWatchlistEntry({ name: "A", profileUrl: "http://x" }).ok, false);
  const v = validateWatchlistEntry({ name: "A", profileUrl: "https://www.youtube.com/channel/UC1234567890abcdefghij" });
  assert.equal(v.ok, true); assert.equal(v.entry.platform, "YOUTUBE");
});
test("parses RSS, drops non-YouTube links", () => {
  const { channelTitle, videos } = parseYouTubeRss(RSS);
  assert.equal(channelTitle, "Test Artist"); assert.equal(videos.length, 2);
  assert.match(videos[1].title, /Acoustic Cover & Live/);
});
test("scores signals with evidence, no invented facts", () => {
  const { videos } = parseYouTubeRss(RSS);
  const s = scoreBuyerSignals(videos, new Date("2026-12-21T00:00:00Z"));
  assert.ok(s.score >= 50); assert.ok(s.evidence.length >= 2);
  assert.match(s.disclaimer, /not confirmed/);
  assert.equal(scoreBuyerSignals([], new Date()).label, "NO_SIGNAL");
});
test("conversion payload preserves contact honesty + tenant guard", () => {
  const lead = buildBuyerLead({ id: "1", name: "A", profile_url: "https://youtube.com/channel/x", contact_route: null },
    { score: 70, reasons: ["r"], evidence: [{ title: "t", url: "https://www.youtube.com/watch?v=abc" }] }, "biz1");
  assert.equal(lead.contactability, "UNKNOWN"); assert.equal(lead.email, null);
  assert.equal(lead.source, "buyer-watchlist:1");
  assert.throws(() => buildBuyerLead({ business_id: "other", name: "A" }, {}, "biz1"), /FORBIDDEN/);
});
test("outreach references real video, never auto-sends", () => {
  const d = generateBuyerOutreach({ entry: { name: "A" },
    signal: { latestVideo: { title: "New Song | Official Lyric Video", url: "https://www.youtube.com/watch?v=abc" } },
    profile: { offerings: ["lyrical video editing"] } });
  assert.match(d.body, /New Song/); assert.equal(d.autoSend, false); assert.equal(d.requiresApproval, true);
  assert.doesNotMatch(d.body, /₹|\$|guarantee|million views/i);
});
