/**
 * Intent classifier for the workspace assistant.
 *
 * Pure and dependency-free, so the same code runs in the browser and in the
 * Convex backend, and is covered by unit tests. Each intent owns a set of
 * weighted phrases; the highest total wins and the margin over the runner-up
 * becomes the confidence. A low margin means "ask the person what they meant"
 * instead of guessing.
 */

export type Intent =
  | "greeting"
  | "thanks"
  | "help"
  | "scoring"
  | "resume"
  | "interview"
  | "privacy"
  | "messaging"
  | "apply_how"
  | "location"
  | "ai_tools"
  | "account"
  | "unread"
  | "status"
  | "improve"
  | "best_match"
  | "job_fit"
  | "pipeline"
  | "followups"
  | "job_posts"
  | "top_candidates"
  | "candidate_lookup"
  | "moderation"
  | "overview"
  | "unknown";

export type Classification = {
  intent: Intent;
  /** 0..1 — how clearly the winner beat the next best intent. */
  confidence: number;
  runnerUp?: Intent;
};

type Rule = { pattern: RegExp; weight: number };

const w = (weight: number, ...patterns: RegExp[]): Rule[] =>
  patterns.map((pattern) => ({ pattern, weight }));

/** Intents that never need workspace data and can be answered instantly. */
export const GENERAL_INTENTS: ReadonlySet<Intent> = new Set<Intent>([
  "greeting",
  "thanks",
  "help",
  "scoring",
  "resume",
  "interview",
  "privacy",
  "messaging",
  "apply_how",
  "location",
  "ai_tools",
  "account",
]);

const RULES: Record<Exclude<Intent, "unknown" | "job_fit" | "candidate_lookup">, Rule[]> = {
  greeting: [
    ...w(6, /^(hi|hey|hello|yo|sup|hola|good (morning|afternoon|evening)|kamusta|kumusta|musta)\b/),
  ],
  thanks: [...w(6, /^(thanks|thank you|salamat|ty|thx|cheers)\b/, /\bthank(s| you)\b/)],
  help: [
    ...w(
      6,
      /^(help|\?+)$/,
      /\bwhat can you (do|help)/,
      /\bwhat do you do\b/,
      /\bhow (can|do) you help\b/,
      /\b(capabilities|commands|features)\b/,
      /\bwhat (can|should) i ask\b/,
    ),
  ],
  scoring: [
    ...w(
      5,
      /\bhow (is|are|does|do)\b.*\b(score|scored|scoring|rank|ranked|ranking|calculated|computed|rated)\b/,
      /\b(scoring|score) (work|system|method|formula|mean)/,
      /\bwhat does (qualified|conditional|conditionally qualified|not qualified)\b/,
      /\bwhy (am i|was i|is .* ) (not )?(qualified|rejected|ranked)\b/,
      /\bmatch (score|percentage|percent)\b/,
    ),
    ...w(3, /\b(scoring|bucket|weights?|mandatory|preferred requirement)\b/),
    ...w(2, /\b(score|qualification)\b/),
  ],
  resume: [
    ...w(
      5,
      /\b(resume|resum[eé]|cv|curriculum vitae)\b/,
      /\bcover letter\b/,
      /\b(bullet points?|work history|summary statement)\b/,
    ),
    ...w(2, /\b(portfolio|headline)\b/),
  ],
  interview: [
    ...w(
      5,
      /\binterview(s|ing)?\b/,
      /\b(schedule|reschedule|book) (a |an |the )?(slot|call|meeting|time)\b/,
      /\b(panel|screening call|final round)\b/,
    ),
    ...w(2, /\b(calendar|availability|video call|in[- ]person)\b/),
  ],
  privacy: [
    ...w(
      5,
      /\b(privacy|private data|personal data|data protection|confidential)\b/,
      /\bwho (can|could|will) (see|view|read|access)\b/,
      /\bis my (data|info|information|resume|profile) (safe|secure|private|visible)\b/,
      /\b(delete|remove|erase) my (data|account|resume|profile|information)\b/,
    ),
    ...w(2, /\b(security|secure|safe|visible|share(d)? with)\b/),
  ],
  messaging: [
    ...w(
      5,
      /\b(how|where) (do|can|to) i (message|chat|contact|reach|talk)\b/,
      /\b(start|open|send) (a )?(conversation|message|chat|thread)\b/,
      /\bhow do (messages|threads|conversations) work\b/,
      /\b(contact|message|email) (the )?(employer|applicant|company|recruiter|candidate)\b/,
    ),
    ...w(2, /\b(chat|thread|inbox)\b/),
  ],
  apply_how: [
    ...w(
      6,
      /\bhow (do|can|should|to) (i |you )?(apply|submit|send (in )?(an )?application)\b/,
      /\bhow (do|can) i (get|land) (a |the )?(job|role|position|hired)\b/,
      /\bwhere (do|can) i apply\b/,
      /\b(application|apply) (process|steps|requirements|procedure)\b/,
      /\bwhat (do|should) i need to apply\b/,
      /\bknockout\b/,
    ),
    ...w(10, /\bwithdraw (my |an |the )?application\b/),
    ...w(2, /\b(apply|applying)\b/),
  ],
  location: [
    ...w(
      6,
      /\b(map|maps|directions?|coordinates|google maps|pin|geolocation)\b/,
      /\bwhere (is|are) (the )?(job|office|company|workplace|site)\b/,
      /\b(how far|commute|distance)\b/,
      /\b(job|office|work) location\b/,
      /\bnear me\b/,
    ),
  ],
  ai_tools: [
    ...w(
      9,
      /\b(ai (tools?|studio|features?|assistant|writer)|smart (tools?|features?))\b/,
      /\binterview (prep|practice|coach|questions)\b/,
      /\b(write|draft|generate|make|create) (me )?(a |an |my )?(job (description|post|posting|ad)|cover letter|resume|cv)\b/,
      /\b(skill (gap|gaps)|learning (plan|path)|career (path|roadmap))\b.*\b(roadmap|plan|path)\b/,
      /\b(skill )?(gap )?roadmap\b/,
    ),
  ],
  account: [
    ...w(
      6,
      /\b(change|reset|forgot|update) (my |the )?password\b/,
      /\b(sign ?out|log ?out|sign ?in|log ?in|verification code|otp|2fa|two[- ]factor)\b/,
      /\b(change|update) (my )?(email|name|photo|avatar)\b/,
      /\bdark mode|light mode|theme\b/,
    ),
  ],
  unread: [
    ...w(
      6,
      /\bunread\b/,
      /\b(new|any|pending) (messages?|repl(y|ies)|responses?)\b/,
      /\bdid (they|anyone|employers?|applicants?) (reply|respond|message)\b/,
      /\bany (news|updates?) from\b/,
      /\binbox\b/,
      /\bhave (i|we) (got|received)\b/,
    ),
    ...w(2, /\b(replied|replies|responded)\b/),
  ],
  status: [
    ...w(
      6,
      /\b(status|progress|update) (of|on|for) (my )?(application|applications|apps)\b/,
      /\bwhere (do|does) (my )?(application|applications) stand\b/,
      /\bmy (application|applications)\b/,
      /\bhave i (applied|been (shortlisted|rejected|hired))\b/,
      /\bwhat (jobs|roles|positions) (did|have) i appl/,
      /\bwhat (jobs|roles) (did|have) i applied\b/,
      /\b(shortlisted|rejected|hired|offer)\b/,
    ),
    ...w(2, /\b(applied|applications?)\b/),
  ],
  improve: [
    ...w(
      6,
      /\b(improve|strengthen|boost|enhance|upgrade|fix)\b.*\b(profile|chances|odds|score|skills|evidence|application)\b/,
      /\bwhat (should|can|do) i (improve|add|learn|work on|fix|change)\b/,
      /\b(gaps?|missing|lacking|weak(ness(es)?)?)\b/,
      /\bhow (can|do) i (stand out|get better|qualify|become qualified)\b/,
      /\bwhat (am i|do i) (missing|lack|need)\b/,
      /\bwhy (am i )?not qualified\b/,
    ),
    ...w(2, /\b(improve|skills?|profile|evidence|tips?|advice)\b/),
  ],
  best_match: [
    ...w(
      6,
      /\b(best|top|strongest|highest|ideal|right|good) (fit|match|role|job|roles|jobs|opportunit)/,
      /\bwhich (open )?(role|job|roles|jobs|position)s? (fits?|suits?|matches?|is best|should i)\b/,
      /\bwhat (jobs?|roles?) (fit|suit|match|am i qualified)\b/,
      /\b(recommend|suggest)\b.*\b(job|role|position)s?\b/,
      /\bwhere should i apply\b/,
      /\bjobs? for me\b/,
    ),
    ...w(2, /\b(match(es)?|fit|recommend(ation)?s?)\b/),
  ],
  pipeline: [
    ...w(
      6,
      /\bpipeline\b/,
      /\b(summari[sz]e|overview|snapshot|breakdown) (of )?(my |the )?(applicants?|applications|candidates|hiring)\b/,
      /\bhow many (applicants?|applications|candidates)\b/,
      /\bhiring (status|progress|summary)\b/,
    ),
    ...w(2, /\b(applicants?|candidates?|applications)\b/),
  ],
  top_candidates: [
    ...w(
      6,
      /\b(best|top|strongest|highest|most qualified) (candidates?|applicants?)\b/,
      /\bwho (should i|to) (hire|interview|shortlist|review)\b/,
      /\bwho('s| is) (the )?(best|strongest|most qualified)\b/,
      /\brank(ed|ing)? (my )?(candidates|applicants)\b/,
    ),
  ],
  followups: [
    ...w(
      6,
      /\bfollow[- ]?ups?\b/,
      /\b(need|needs|require)s? (a )?(follow|attention|review|action)\b/,
      /\b(pending|waiting|overdue|outstanding) (decisions?|reviews?|conditions?|applicants?)\b/,
      /\b(dated )?conditions?\b/,
      /\bdeadlines?\b/,
      /\bwhat should i do (next|first|today)\b/,
    ),
  ],
  job_posts: [
    ...w(
      6,
      /\b(my )?job (posts?|postings?|listings?|ads?)\b/,
      /\bhow (do|does) my (jobs?|posts?|listings?|roles?) look\b/,
      /\b(post|create|publish|add) (a |an )?(new )?(job|role|listing|vacancy)\b/,
      /\b(requirements?|vacanc(y|ies)|openings?)\b/,
    ),
  ],
  moderation: [
    ...w(
      6,
      /\bmoderat(e|ion)\b/,
      /\bsuspend(ed|ing)?\b/,
      /\b(review|flag(ged)?|report(ed|s)?|abuse|spam|risk)\b/,
      /\bwhat should i review\b/,
    ),
  ],
  overview: [
    ...w(
      4,
      /\b(overview|summary|summari[sz]e|snapshot|dashboard|how (am i|are we) doing|stats|statistics|numbers)\b/,
      /\bhow many (accounts|users|jobs|roles)\b/,
      /\bwhat('s| is) (going on|new|happening)\b/,
    ),
  ],
};

/** Intents that make sense for each role; the rest are ignored. */
const ROLE_INTENTS: Record<string, ReadonlySet<Intent>> = {
  applicant: new Set<Intent>([
    ...GENERAL_INTENTS,
    "unread",
    "status",
    "improve",
    "best_match",
    "job_fit",
    "overview",
  ]),
  employer: new Set<Intent>([
    ...GENERAL_INTENTS,
    "unread",
    "pipeline",
    "followups",
    "job_posts",
    "top_candidates",
    "candidate_lookup",
    "overview",
  ]),
  admin: new Set<Intent>([...GENERAL_INTENTS, "moderation", "overview", "job_posts"]),
};

/** Lowercase, drop punctuation and collapse Taglish fillers. */
export function normalizePrompt(prompt: string): string {
  return prompt
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'?\s/-]/g, " ")
    .replace(/\b(po|ba|naman|lang|na|ng|sa|ako|ko|mo|please|pls|plz|kindly)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function classifyPrompt(prompt: string, role: string): Classification {
  const text = normalizePrompt(prompt);
  if (!text) return { intent: "help", confidence: 1 };

  const allowed = ROLE_INTENTS[role] ?? ROLE_INTENTS.applicant;
  const scores: Array<[Intent, number]> = [];

  for (const [intent, rules] of Object.entries(RULES) as Array<[Intent, Rule[]]>) {
    if (!allowed.has(intent)) continue;
    let total = 0;
    for (const rule of rules) {
      if (rule.pattern.test(text)) total += rule.weight;
    }
    // Short greetings should not be outvoted by incidental keywords.
    if (total > 0) scores.push([intent, total]);
  }

  if (scores.length === 0) return { intent: "unknown", confidence: 0 };

  scores.sort((a, b) => b[1] - a[1]);
  const [intent, top] = scores[0];
  const second = scores[1];
  const confidence = second ? Math.max(0, (top - second[1]) / top) : 1;
  return { intent, confidence: Math.min(1, confidence), runnerUp: second?.[0] };
}

/** Words that carry meaning when matching a name or job title in a question. */
const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "of", "for", "at", "in", "on", "to", "is", "am", "are",
  "my", "me", "i", "do", "does", "can", "how", "what", "who", "which", "am", "be", "it",
  "role", "job", "position", "applicant", "candidate", "application", "fit", "qualified",
  "qualify", "score", "chance", "chances", "match", "about", "with", "this", "that", "good",
  "doing", "stand", "status", "ready", "enough", "apply", "yet", "any", "have", "has",
]);

export function significantTokens(prompt: string): string[] {
  return normalizePrompt(prompt)
    .split(" ")
    .map((token) => token.replace(/[^a-z0-9]/g, ""))
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

/**
 * Find the entity (job title, applicant name) a question refers to.
 * Returns the best candidate only when most of its words appear in the prompt.
 */
export function matchEntity<T>(
  prompt: string,
  candidates: T[],
  label: (candidate: T) => string,
): T | undefined {
  const tokens = new Set(significantTokens(prompt));
  if (tokens.size === 0) return undefined;
  let best: { candidate: T; score: number } | undefined;
  for (const candidate of candidates) {
    const words = significantTokens(label(candidate));
    if (words.length === 0) continue;
    const hits = words.filter((word) => tokens.has(word)).length;
    const score = hits / words.length;
    if (hits > 0 && score >= 0.5 && (!best || score > best.score)) {
      best = { candidate, score };
    }
  }
  return best?.candidate;
}
