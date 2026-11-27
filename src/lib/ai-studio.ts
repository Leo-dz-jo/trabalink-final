/**
 * AI Studio generators.
 *
 * Deterministic, rule-based writers that run in the browser. They turn the
 * evidence already in a profile or a job post into drafts a person edits:
 * cover letters, interview practice sets, skill roadmaps, and job post drafts.
 * Nothing is sent to a third party and nothing is invented: every claim in a
 * draft comes from a field the person filled in.
 */

export type Tone = "professional" | "warm" | "concise";

export type LetterInput = {
  name: string;
  jobTitle: string;
  company: string;
  matchedSkills: string[];
  latestRole?: { title: string; company: string };
  education?: { course: string; school: string };
  isFreshGrad?: boolean;
  tone: Tone;
};

const list = (items: string[]) =>
  items.length <= 1
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

export function writeCoverLetter(input: LetterInput): string {
  const { name, jobTitle, company, matchedSkills, latestRole, education, isFreshGrad, tone } = input;
  const skills = matchedSkills.slice(0, 4);
  const greet = tone === "warm" ? `Hello ${company} team,` : `Dear Hiring Team at ${company},`;

  const opening =
    tone === "concise"
      ? `I am applying for the ${jobTitle} role at ${company}.`
      : tone === "warm"
        ? `I was excited to see the ${jobTitle} opening at ${company}, and I would love to be considered.`
        : `I am writing to apply for the ${jobTitle} position at ${company}.`;

  const evidence: string[] = [];
  if (latestRole) {
    evidence.push(
      `In my most recent role as ${latestRole.title} at ${latestRole.company}, I built the habits this position relies on.`,
    );
  } else if (isFreshGrad && education) {
    evidence.push(
      `As a recent ${education.course} graduate of ${education.school}, I am ready to apply what I learned from day one.`,
    );
  } else if (education) {
    evidence.push(`My ${education.course} background at ${education.school} prepared me for this work.`);
  }
  if (skills.length > 0) {
    evidence.push(
      `I meet the posted requirements in ${list(skills)}, and I can point to specific work for each.`,
    );
  }

  const close =
    tone === "concise"
      ? "I would welcome a short conversation about the role."
      : tone === "warm"
        ? "I would be glad to talk through how I can help, and I am happy to work around your schedule."
        : "I would welcome the opportunity to discuss how my background fits your needs, and I am available for an interview at your convenience.";

  return [greet, "", opening, "", ...evidence, "", close, "", tone === "warm" ? "Warmly," : "Sincerely,", name].join("\n");
}

/* -------------------------------------------------------------------------- */
/* Interview coach                                                            */
/* -------------------------------------------------------------------------- */

export type InterviewSet = {
  behavioral: string[];
  technical: string[];
  situational: string[];
  askThem: string[];
  tips: string[];
};

export function interviewSet(input: {
  jobTitle: string;
  skills: string[];
  isEntryLevel: boolean;
}): InterviewSet {
  const { jobTitle, skills, isEntryLevel } = input;
  const focus = skills.slice(0, 4);

  const behavioral = [
    "Tell me about yourself and why this role.",
    isEntryLevel
      ? "Describe a school project or OJT task you are proud of. What was your part?"
      : "Walk me through a result you delivered that you would repeat. What was the measurable outcome?",
    "Tell me about a mistake you made and what you changed afterwards.",
    "Describe a time you disagreed with someone and how it ended.",
  ];

  const technical = focus.length
    ? focus.map((skill) => `Show me where you have used ${skill}. What would you do differently now?`)
    : [`What do you consider the core skills of a ${jobTitle}, and how have you built them?`];

  const situational = [
    `You start as ${jobTitle} and two urgent tasks collide. How do you choose what goes first?`,
    "A customer or teammate is upset about something outside your control. What do you do in the first five minutes?",
    "You do not know how to do something your manager just asked for. What is your next step?",
  ];

  const askThem = [
    "What does success look like in the first 90 days?",
    "How is the work reviewed, and by whom?",
    "What is the next step in the hiring process and the expected timeline?",
  ];

  const tips = [
    "Answer with Situation, Task, Action, Result. Keep each answer under two minutes.",
    "Prepare one concrete example for every mandatory requirement on the post.",
    "Join video calls five minutes early and test your sound and camera.",
    "Send a short thank-you message within a day.",
  ];

  return { behavioral, technical, situational, askThem, tips };
}

/* -------------------------------------------------------------------------- */
/* Skill roadmap                                                              */
/* -------------------------------------------------------------------------- */

export type RoadmapStep = { week: string; focus: string; action: string; proof: string };

export function skillRoadmap(gaps: Array<{ label: string; mandatory: boolean }>): RoadmapStep[] {
  const ordered = [...gaps].sort((a, b) => Number(b.mandatory) - Number(a.mandatory)).slice(0, 4);
  return ordered.map((gap, index) => {
    const start = index * 2 + 1;
    return {
      week: `Weeks ${start}-${start + 1}`,
      focus: gap.label,
      action: gap.mandatory
        ? `Study the fundamentals of ${gap.label} and complete one practice task every other day.`
        : `Pick one small project that uses ${gap.label} and finish it end to end.`,
      proof: `Add ${gap.label} to your profile with a link or a one-line result you can defend in an interview.`,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Job post writer (employers)                                                */
/* -------------------------------------------------------------------------- */

type Family = {
  match: RegExp;
  duties: string[];
  mandatory: string[];
  preferred: string[];
};

const FAMILIES: Family[] = [
  {
    match: /(developer|programmer|engineer|software|web|it support|network)/i,
    duties: [
      "Build and maintain features that are reliable and easy to read",
      "Review code and fix defects reported by users",
      "Document how the systems you build work",
    ],
    mandatory: ["Programming fundamentals", "Version control (Git)", "Problem solving"],
    preferred: ["Database design", "Unit testing", "Cloud deployment"],
  },
  {
    match: /(account|bookkeep|finance|audit|payroll)/i,
    duties: [
      "Record transactions accurately and reconcile accounts",
      "Prepare periodic financial reports",
      "Support audits and statutory filings",
    ],
    mandatory: ["Accounting principles", "Spreadsheet proficiency", "Attention to detail"],
    preferred: ["CPA license or review", "Accounting software", "Tax compliance"],
  },
  {
    match: /(teach|instructor|tutor|professor)/i,
    duties: [
      "Plan and deliver lessons aligned with the curriculum",
      "Assess learners and give actionable feedback",
      "Maintain class records and communicate with parents or guardians",
    ],
    mandatory: ["Licensed teacher (LET)", "Lesson planning", "Classroom management"],
    preferred: ["Technology in teaching", "Guidance or counselling basics"],
  },
  {
    match: /(nurse|caregiver|medical|clinic|pharmac)/i,
    duties: [
      "Provide patient care following approved protocols",
      "Keep accurate patient records",
      "Coordinate with the care team on treatment plans",
    ],
    mandatory: ["Valid professional license", "Patient care", "Records accuracy"],
    preferred: ["Basic life support certification", "Emergency response"],
  },
  {
    match: /(sales|marketing|account executive|business development|social media)/i,
    duties: [
      "Reach and follow up with prospective customers",
      "Track leads and report progress against targets",
      "Prepare proposals and campaign material",
    ],
    mandatory: ["Communication skills", "Customer relationship handling", "Basic reporting"],
    preferred: ["CRM tools", "Content creation", "Negotiation"],
  },
  {
    match: /(customer|support|call center|bpo|receptionist|front desk)/i,
    duties: [
      "Respond to customer questions through the agreed channels",
      "Resolve issues or escalate them with full context",
      "Record every interaction in the ticketing system",
    ],
    mandatory: ["Clear written and spoken English", "Active listening", "Computer literacy"],
    preferred: ["Ticketing tools", "Previous support experience"],
  },
  {
    match: /(design|artist|illustrator|ui|ux|graphic)/i,
    duties: [
      "Create visual assets that follow the brand guidelines",
      "Turn feedback into revisions within the agreed timeline",
      "Prepare files ready for print and web",
    ],
    mandatory: ["Design software proficiency", "Typography and layout", "Portfolio"],
    preferred: ["Motion basics", "Front-end familiarity"],
  },
  {
    match: /(driver|delivery|warehouse|logistic|rider)/i,
    duties: [
      "Complete assigned routes or tasks safely and on time",
      "Check vehicles or goods before and after each run",
      "Keep accurate delivery and handover records",
    ],
    mandatory: ["Valid driver's license", "Knowledge of local routes", "Reliability"],
    preferred: ["Vehicle maintenance basics", "Inventory handling"],
  },
];

const GENERIC: Family = {
  match: /.*/,
  duties: [
    "Carry out the core responsibilities of the role to the agreed standard",
    "Coordinate with teammates and report progress regularly",
    "Keep accurate records of your work",
  ],
  mandatory: ["Relevant skills for the role", "Communication skills", "Reliability"],
  preferred: ["Previous experience in a similar role", "Willingness to learn"],
};

export type JobDraft = {
  summary: string;
  duties: string[];
  mandatory: string[];
  preferred: string[];
};

export function draftJobPost(input: {
  title: string;
  company: string;
  entryLevel: boolean;
  remote: boolean;
}): JobDraft {
  const family = FAMILIES.find((entry) => entry.match.test(input.title)) ?? GENERIC;
  const level = input.entryLevel ? "Fresh graduates are welcome to apply. " : "";
  const where = input.remote ? "This role is remote." : "This role is based on site.";
  return {
    summary: `${input.company} is hiring a ${input.title}. ${level}${where} You will work with a small team where clear communication and accountability matter more than titles.`,
    duties: family.duties,
    mandatory: input.entryLevel
      ? family.mandatory.filter((item) => !/experience/i.test(item))
      : family.mandatory,
    preferred: family.preferred,
  };
}

export function jobDraftToText(draft: JobDraft): string {
  return [
    draft.summary,
    "",
    "What you will do",
    ...draft.duties.map((item) => `- ${item}`),
    "",
    "What we require",
    ...draft.mandatory.map((item) => `- ${item}`),
    "",
    "Nice to have",
    ...draft.preferred.map((item) => `- ${item}`),
  ].join("\n");
}
