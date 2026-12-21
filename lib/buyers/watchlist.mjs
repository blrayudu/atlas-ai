// Buyer watchlist: "find buyers, not jobs".
// Deterministic, evidence-based signals from permitted public data only:
// user-supplied watchlist entries + YouTube public RSS feeds (no API key,
// no scraping, no fabricated contacts/counts/needs). Inferences are
// labelled as signals with links to the actual public videos.
const clean=(v,m=600)=>typeof v==="string"?v.trim().slice(0,m):"";
export function extractYouTubeChannelId(input){
  const s=clean(input,500); if(!s) return null;
  if(/^UC[A-Za-z0-9_-]{20,}$/.test(s)) return s;
  const m=s.match(/youtube\.com\/channel\/(UC[A-Za-z0-9_-]{20,})/i);
  return m?m[1]:null;
}
export function validateWatchlistEntry(input={}){
  const name=clean(input.name,160), niche=clean(input.niche,160);
  const profileUrl=clean(input.profileUrl||input.profile_url,500);
  const contactRoute=clean(input.contactRoute||input.contact_route,500);
  const notes=clean(input.notes,1000);
  if(!name) return {ok:false,error:"Name is required."};
  if(profileUrl && !/^https:\/\//i.test(profileUrl)) return {ok:false,error:"Profile URL must start with https://"};
  const channelId=extractYouTubeChannelId(profileUrl)||extractYouTubeChannelId(input.channelId||input.channel_id||"");
  const platform=channelId?"YOUTUBE":(/instagram\.com/i.test(profileUrl)?"INSTAGRAM":profileUrl?"WEB":"OTHER");
  return {ok:true,entry:{name,niche,profile_url:profileUrl||null,platform,channel_id:channelId,
    contact_route:contactRoute||null,notes}};
}
const decode=s=>s.replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">")
  .replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").trim();
export function parseYouTubeRss(xml){
  if(typeof xml!=="string"||!xml.includes("<feed")) return {channelTitle:"",videos:[]};
  const channelTitle=decode((xml.match(/<feed[\s\S]*?<title>([\s\S]*?)<\/title>/)||[])[1]||"");
  const videos=[];
  for(const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)){
    const e=m[1];
    const title=decode((e.match(/<title>([\s\S]*?)<\/title>/)||[])[1]||"");
    const link=(e.match(/<link[^>]*href="([^"]+)"/)||[])[1]||"";
    const published=(e.match(/<published>([^<]+)<\/published>/)||[])[1]||"";
    const videoId=(e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)||[])[1]||"";
    if(title&&/^https:\/\/(www\.)?youtube\.com\//.test(link))
      videos.push({title,url:link,publishedAt:published||null,videoId:videoId||null});
  }
  return {channelTitle,videos};
}
const KEYWORDS=[
  [/lyric(s|al)?\s*(video)?/i,"lyric-video content — a direct fit for lyrical video editing"],
  [/\b(official\s*)?(song|single|album|track)\b.*\b(release|out now|teaser|promo)/i,"song release activity"],
  [/\b(teaser|trailer|promo|coming soon)\b/i,"teaser/promo content"],
  [/\b(cover|unplugged|acoustic|live session)\b/i,"cover/session content that often needs clean edits"],
  [/\b(reel|shorts?|status video)\b/i,"short-form content"],
  [/\b(audio only|full audio|jukebox)\b/i,"audio-led posts — possible gap for visual/lyric versions"],
];
export function scoreBuyerSignals(videos=[],now=new Date()){
  const list=Array.isArray(videos)?videos.filter(v=>v&&v.title&&v.url):[];
  const reasons=[],evidence=[]; let score=0;
  if(!list.length) return {score:0,label:"NO_SIGNAL",reasons:["No public uploads found in feed."],evidence:[],videoCount:0,latestVideo:null};
  const dates=list.map(v=>Date.parse(v.publishedAt)).filter(Number.isFinite).sort((a,b)=>b-a);
  const latest=dates[0]; const ageDays=latest?(now-latest)/864e5:null;
  if(ageDays!==null&&ageDays<=14){score+=30;reasons.push(`Uploaded within the last ${Math.max(1,Math.round(ageDays))} day(s) — currently active.`);}
  else if(ageDays!==null&&ageDays<=45){score+=18;reasons.push("Uploaded within the last 45 days.");}
  else if(ageDays!==null){score+=5;reasons.push("No recent uploads in feed — may be inactive.");}
  const last90=dates.filter(d=>(now-d)<=90*864e5).length;
  if(last90>=6){score+=25;reasons.push(`${last90} uploads in 90 days — steady cadence, likely ongoing editing need (signal, not confirmed).`);}
  else if(last90>=3){score+=15;reasons.push(`${last90} uploads in 90 days.`);}
  else if(last90>=1){score+=7;reasons.push(`${last90} upload(s) in 90 days.`);}
  const hits=new Set();
  for(const v of list.slice(0,15)) for(const [re,label] of KEYWORDS)
    if(re.test(v.title)&&!hits.has(label)){hits.add(label);score+=12;
      reasons.push(`Signal: ${label} — "${v.title}"`);
      evidence.push({title:v.title,url:v.url,publishedAt:v.publishedAt||null,signal:label});}
  score=Math.min(100,score);
  const label=score>=60?"STRONG_SIGNAL":score>=35?"MODERATE_SIGNAL":score>0?"WEAK_SIGNAL":"NO_SIGNAL";
  return {score,label,reasons,evidence:evidence.slice(0,6),videoCount:list.length,
    latestVideo:list[0]||null,checkedAt:now.toISOString(),
    disclaimer:"Signals inferred from public upload titles/dates only; need is not confirmed."};
}
export function buildBuyerLead(entry,signal,businessId){
  if(!entry||!businessId) throw new Error("Entry and business are required.");
  if(entry.business_id&&entry.business_id!==businessId) throw new Error("FORBIDDEN");
  const s=signal||entry.last_signal||{};
  return {business_id:businessId,name:entry.name,email:null,phone:null,
    contact_route:entry.contact_route||entry.profile_url||null,
    contactability:entry.contact_route?"CONTACTABLE":"UNKNOWN",
    source:`buyer-watchlist:${entry.id}`,status:"NEW",
    score:Number.isFinite(s.score)?s.score:0,
    service:entry.niche||null,
    notes:[entry.notes||"",...(s.reasons||[])].filter(Boolean).join("\n"),
    evidence:s.evidence||[]};
}
export function generateBuyerOutreach({entry={},signal={},profile={},senderName=""}={}){
  const latest=signal.latestVideo||(signal.evidence||[])[0]||null;
  const offerings=Array.isArray(profile.offerings)?profile.offerings.slice(0,3):[];
  const portfolio=Array.isArray(profile.portfolioUrls)?profile.portfolioUrls.slice(0,2):[];
  const lines=[`Hi ${entry.name||"there"},`,""];
  if(latest?.title) lines.push(`I saw your recent upload "${latest.title}" and wanted to introduce myself.`);
  else lines.push("I follow your work and wanted to introduce myself.");
  if(offerings.length) lines.push("",`I help creators/artists with ${offerings.join(", ")}.`);
  if(portfolio.length) lines.push("",`Examples of my work: ${portfolio.join(" · ")}`);
  lines.push("","If you ever need support with edits for upcoming releases or short-form cuts, I would be happy to share ideas first — no pressure.",
    "","Thanks for your time,",clean(senderName,120)||clean(profile.businessName,120)||"[Your name]");
  if(latest?.url) lines.push("",`Reference: ${latest.url}`);
  return {tone:"FRIENDLY",subject:latest?.title?`Re: ${latest.title}`.slice(0,160):"Introduction",
    body:lines.join("\n"),status:"DRAFT",requiresApproval:true,autoSend:false};
}
