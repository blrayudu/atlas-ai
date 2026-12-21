// Deterministic outreach draft generation.
// Rules: only facts supplied in profile/lead/opportunity may appear.
// No invented prices, results, clients, availability or credentials.
// Missing sender name stays as an explicit [Your name] placeholder.
// Drafts are never sent by Atlas; a human approves, copies and sends.
export const OUTREACH_TONES = ["PROFESSIONAL","FRIENDLY","DIRECT"];
export const OUTREACH_CHANNELS = ["EMAIL","MESSAGE","OTHER"];
const clean = (v, max=600) => typeof v === "string" ? v.trim().slice(0,max) : "";
const list = (v) => Array.isArray(v) ? v.filter(x=>typeof x==="string"&&x.trim()).map(x=>x.trim()) : [];
export function generateOutreachDraft({ profile = {}, lead = {}, opportunity = {}, tone = "PROFESSIONAL", senderName = "" } = {}) {
  const t = OUTREACH_TONES.includes(tone) ? tone : "PROFESSIONAL";
  const recipient = clean(lead.name) && lead.name !== "Unidentified lead" ? clean(lead.name) : "";
  const service = clean(lead.service) || clean(opportunity.serviceIntent);
  const summary = clean(opportunity.summary || lead.notes, 400);
  const offerings = list(profile.offerings).slice(0,3);
  const portfolio = list(profile.portfolioUrls).slice(0,2);
  const profileSummary = clean(profile.summary, 300);
  const sourceUrl = clean(opportunity.sourceUrl, 500);
  const greeting = t === "FRIENDLY"
    ? (recipient ? `Hi ${recipient},` : "Hi there,")
    : (recipient ? `Hello ${recipient},` : "Hello,");
  const lines = [greeting, ""];
  if (summary) lines.push(t === "DIRECT"
    ? `I saw this requirement: ${summary}`
    : `I came across your requirement and wanted to reach out: ${summary}`);
  else if (service) lines.push(`I understand you may be looking for help with ${service}.`);
  else lines.push("I wanted to introduce myself and see if I can help.");
  if (profileSummary) lines.push("", profileSummary);
  if (offerings.length) lines.push("", `Relevant services I offer: ${offerings.join(", ")}.`);
  if (portfolio.length) lines.push("", `You can see examples of my work here: ${portfolio.join(" · ")}`);
  lines.push("", t === "DIRECT"
    ? "Would a short call this week work to discuss scope and next steps?"
    : t === "FRIENDLY"
      ? "Would you be open to a quick chat about what you need? Happy to share ideas first."
      : "Would you be open to a brief conversation about your requirements and timeline?");
  lines.push("", t === "FRIENDLY" ? "Thanks for your time," : "Kind regards,", clean(senderName,120) || clean(profile.businessName,120) || clean(profile.name,120) || "[Your name]");
  if (sourceUrl) lines.push("", `Reference: ${sourceUrl}`);
  const subject = service ? `Re: ${service}` : "Introduction";
  return { tone: t, subject, body: lines.join("\n"),
    factsUsed: { recipient: Boolean(recipient), service: Boolean(service), summary: Boolean(summary),
      profileSummary: Boolean(profileSummary), offerings: offerings.length, portfolioLinks: portfolio.length,
      sourceUrl: Boolean(sourceUrl), senderName: Boolean(clean(senderName) || clean(profile.businessName) || clean(profile.name)) },
    status: "DRAFT", requiresApproval: true, autoSend: false };
}
export function validateDraftEdit(body) {
  const text = clean(body, 8000);
  if (!text) return { ok:false, error:"Draft body cannot be empty." };
  return { ok:true, body:text };
}
