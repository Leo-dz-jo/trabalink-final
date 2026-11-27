/**
 * Local assistant engine.
 *
 * Runs in the browser with no network request. It answers the questions that
 * never need workspace data (how scoring works, how to apply, privacy, ...)
 * instantly, and is the fallback when the live workspace is unreachable. The
 * backend reuses `playbookFor` so both sides give identical answers.
 *
 * It is deliberately honest: when live data cannot be read it says so instead
 * of inventing numbers.
 */

import {
  GENERAL_INTENTS,
  classifyPrompt,
  type Classification,
  type Intent,
} from "./assistant-intents";

export type CopilotLink = { label: string; to: string };

export type CopilotReply = {
  answer: string;
  highlights: string[];
  links: CopilotLink[];
  /** Follow-up questions the person can tap. */
  suggestions?: string[];
};

export type CopilotRole = "applicant" | "employer" | "admin" | string;

export type LocalMode = "offline" | "error";

/** Intents answered locally without contacting the workspace. */
export function isLocalIntent(prompt: string, role: CopilotRole): boolean {
  const { intent } = classifyPrompt(prompt, role);
  return GENERAL_INTENTS.has(intent);
}

export const ROLE_PROMPTS: Record<string, string[]> = {
  applicant: [
    "Which open role fits me best?",
    "What should I improve?",
    "Status of my applications",
    "Any unread replies?",
  ],
  employer: [
    "Summarize my pipeline",
    "Who needs a follow-up?",
    "Who are my best candidates?",
    "How do my job posts look?",
  ],
  admin: [
    "Give me a moderation overview",
    "What should I review first?",
    "How many accounts are suspended?",
  ],
};

export const ROLE_LINKS: Record<string, CopilotLink[]> = {
  applicant: [
    { label: "Browse roles", to: "/app/jobs" },
    { label: "Your feed", to: "/app" },
  ],
  employer: [
    { label: "Dashboard", to: "/app" },
    { label: "Pipeline", to: "/app/employer/pipeline" },
  ],
  admin: [{ label: "Console", to: "/app/admin" }],
};

type Entry = (role: string, firstName: string) => CopilotReply;

const isEmployer = (role: string) => role === "employer";

const PLAYBOOK: Partial<Record<Intent, Entry>> = {
  scoring: (role) => ({
    answer:
      "Every role is scored from its own requirements. Mandatory requirements must be met, preferred ones only trim the score, and requirements marked obtainable later become dated conditions instead of automatic rejections. Entry-level roles shift weight toward education, honors, OJT, and credentials.",
    highlights: [
      "Qualified: every mandatory requirement is met",
      "Conditionally qualified: a dated license, exam, or degree is still outstanding",
      "Not qualified: at least one mandatory requirement is missing",
      "A person always reviews the result; nothing is rejected silently",
    ],
    links: isEmployer(role)
      ? [
          { label: "Pipeline", to: "/app/employer/pipeline" },
          { label: "Job posts", to: "/app/employer/jobs" },
        ]
      : [{ label: "See your matches", to: "/app/jobs" }],
  }),

  resume: (role) =>
    isEmployer(role)
      ? {
          answer:
            "Applicants submit the profile and resume they built in TRABALINK, so you review the same evidence the score was computed from. Open an applicant to see their resume, skills, and each requirement check side by side.",
          highlights: ["Resume files open from the applicant review page"],
          links: [{ label: "Open pipeline", to: "/app/employer/pipeline" }],
        }
      : {
          answer:
            "The Resume AI studio works from your profile evidence: it lists what is missing, names the keywords your target roles expect, and drafts a cover letter you can edit. The review is rule-based and runs inside the app.",
          highlights: [
            "One page under five years of experience, two at most otherwise",
            "Lead each bullet with the action, then the measurable result",
            "Mirror an employer's requirement wording only where it is true",
          ],
          links: [
            { label: "Open Resume AI", to: "/app/resume" },
            { label: "Update profile", to: "/app/profile" },
          ],
        },

  interview: (role) =>
    isEmployer(role)
      ? {
          answer:
            "Book interviews from an applicant's review page: pick a date, a time, and a format, and the applicant is notified with a matching calendar entry. Reschedule or cancel from Interviews; the candidate always sees the change.",
          highlights: [
            "Pipeline, then applicant, then Schedule interview",
            "Video and in-person formats carry their own location detail",
            "Attach a scorecard after the conversation",
          ],
          links: [
            { label: "Interviews", to: "/app/interviews" },
            { label: "Pipeline", to: "/app/employer/pipeline" },
          ],
        }
      : {
          answer:
            "Booked slots appear under Interviews with the date, local time, and format. Confirm early, join a few minutes before a video call, and prepare two specific stories that prove the requirements on the post. The Interview coach in AI Studio generates practice questions for any role.",
          highlights: [
            "Check the time zone shown on the booking",
            "Prepare one example per mandatory requirement",
            "Have a question ready about the first 90 days",
          ],
          links: [
            { label: "Interviews", to: "/app/interviews" },
            { label: "Interview coach", to: "/app/studio" },
          ],
        },

  privacy: () => ({
    answer:
      "Employers only see the profile you submit with an application. Administrators can moderate accounts and job posts but cannot read private conversations or resume files. You can remove an uploaded resume at any time from your profile.",
    highlights: [
      "Private threads are visible only to the two participants",
      "Resume files are removable from your profile",
      "Suspension blocks writes but never deletes your records",
    ],
    links: [{ label: "Open profile", to: "/app/profile" }],
  }),

  messaging: (role) => ({
    answer: isEmployer(role)
      ? "Message an applicant from their review page or the Messages tab. Threads are grouped per application, so everything about one role stays in one place. Give a decision date rather than leaving a thread silent."
      : "Messages are grouped per application, so everything about one role stays in a single thread. Reply with something specific: the requirement you meet, a date you are available, a document they asked for.",
    highlights: isEmployer(role)
      ? ["Reply to shortlisted candidates within two working days"]
      : ["Reply within a day when an employer asks for availability"],
    links: [{ label: "Open messages", to: "/app/messages" }],
  }),

  apply_how: (role) =>
    isEmployer(role)
      ? {
          answer:
            "Applicants apply from a job page. Your knockout questions are asked first, and the score is computed from the requirements you set when they submit.",
          highlights: ["Add knockout questions only for non-negotiable facts"],
          links: [{ label: "Job posts", to: "/app/employer/jobs" }],
        }
      : {
          answer:
            "Open a role, check your requirement breakdown, then press Apply and answer any knockout questions. Your profile and resume go with the application, and you can follow it under Applications. Fill in your profile first so the score reflects your real evidence.",
          highlights: [
            "Roles marked Qualified need no extra steps",
            "Conditional roles list the dated condition you must meet",
            "You can withdraw an application from the tracker",
          ],
          links: [
            { label: "Browse roles", to: "/app/jobs" },
            { label: "Applications", to: "/app/applications" },
          ],
        },

  location: (role) =>
    isEmployer(role)
      ? {
          answer:
            "When you create or edit a job post, add the work address and pin it: paste a Google Maps link, enter latitude and longitude, or use your current position. Applicants then see an embedded map with directions on the job page.",
          highlights: [
            "Paste a Google Maps share link to fill the coordinates",
            "Use my location drops the pin where you are",
            "Remote roles can skip the pin",
          ],
          links: [{ label: "Post a job", to: "/app/employer/jobs/new" }],
        }
      : {
          answer:
            "Jobs with a pinned workplace show an embedded map on the job page, with a button that opens directions in Google Maps. Remote roles show no pin.",
          highlights: ["Open a role and scroll to Location"],
          links: [{ label: "Browse roles", to: "/app/jobs" }],
        },

  ai_tools: (role) =>
    isEmployer(role)
      ? {
          answer:
            "AI Studio can draft a complete job post from a title: summary, responsibilities, and a mandatory vs preferred requirement split you can edit before publishing.",
          highlights: ["Job post writer", "Requirement splitter"],
          links: [{ label: "Open AI Studio", to: "/app/studio" }],
        }
      : {
          answer:
            "AI Studio has a cover letter writer, an interview coach with role-specific practice questions, and a skill roadmap that turns your gaps into a short plan. Resume AI reviews your resume against target roles.",
          highlights: ["Cover letter writer", "Interview coach", "Skill roadmap", "Resume AI"],
          links: [
            { label: "Open AI Studio", to: "/app/studio" },
            { label: "Resume AI", to: "/app/resume" },
          ],
        },

  account: () => ({
    answer:
      "Open the avatar menu in the top right for Password and security, and for signing out. Verification codes are valid for 10 minutes; if one does not arrive, check spam and request a new code.",
    highlights: ["Codes expire after 10 minutes", "The theme switch sits next to the avatar"],
    links: [{ label: "Open profile", to: "/app/profile" }],
  }),
};

export function playbookFor(
  intent: Intent,
  role: string,
  firstName: string,
): CopilotReply | undefined {
  return PLAYBOOK[intent]?.(role, firstName);
}

function helpReply(role: string, firstName: string): CopilotReply {
  return {
    answer: `Here is what I can do, ${firstName}. I read your workspace and answer with real figures: matches, gaps, pipeline counts, unread threads, and scheduling. I also explain scoring, applying, interviews, and privacy. Ask in plain language or tap a suggestion.`,
    highlights: [],
    links: ROLE_LINKS[role] ?? ROLE_LINKS.applicant,
    suggestions: ROLE_PROMPTS[role] ?? ROLE_PROMPTS.applicant,
  };
}

/** Shown when the classifier cannot decide: offers the nearest options. */
export function clarifyReply(
  role: string,
  firstName: string,
  classification: Classification,
): CopilotReply {
  const prompts = ROLE_PROMPTS[role] ?? ROLE_PROMPTS.applicant;
  return {
    answer:
      classification.intent === "unknown"
        ? `I am not sure what you meant, ${firstName}. I can help with ${role === "employer" ? "your pipeline, candidates, and job posts" : role === "admin" ? "moderation and platform counts" : "matches, gaps, applications, and messages"}. Pick one below or rephrase.`
        : `That could go two ways, ${firstName}. Which one did you mean?`,
    highlights: [],
    links: ROLE_LINKS[role] ?? ROLE_LINKS.applicant,
    suggestions: prompts,
  };
}

/** Build a reply with no network access at all. */
export function localCopilotReply({
  prompt,
  role,
  firstName,
  mode,
}: {
  prompt: string;
  role: CopilotRole;
  firstName: string;
  mode?: LocalMode;
}): CopilotReply {
  const classification = classifyPrompt(prompt, role);
  const { intent } = classification;

  if (intent === "help") return helpReply(role, firstName);

  if (intent === "greeting") {
    return {
      answer: `Hello ${firstName}. Ask me about a role, a score, your resume, or your pipeline.`,
      highlights: [],
      links: [],
      suggestions: (ROLE_PROMPTS[role] ?? ROLE_PROMPTS.applicant).slice(0, 3),
    };
  }

  if (intent === "thanks") {
    return {
      answer: "Any time. Ask again whenever something comes up.",
      highlights: [],
      links: [],
    };
  }

  const known = playbookFor(intent, role, firstName);
  if (known) {
    if (!mode) return known;
    const note =
      mode === "offline"
        ? "You are offline, so live figures are unavailable. This answer comes from the built-in guide and still applies."
        : "Your workspace did not answer in time, so this comes from the built-in guide rather than live data.";
    return { ...known, answer: `${known.answer}\n\n${note}` };
  }

  const prompts = ROLE_PROMPTS[role] ?? ROLE_PROMPTS.applicant;

  if (mode === "offline") {
    return {
      answer: `I cannot read your workspace while you are offline, ${firstName}. Once the connection returns I can rank roles, count your pipeline, and check unread threads. Meanwhile I can still explain scoring, applying, interviews, and privacy.`,
      highlights: [],
      links: ROLE_LINKS[role] ?? ROLE_LINKS.applicant,
      suggestions: ["How does scoring work?", "How do I apply?", "Who can see my data?"],
    };
  }

  if (mode === "error") {
    return {
      answer: `I could not reach your workspace just now, ${firstName}. Nothing was changed. Try again in a moment, or ask something general about scoring, applying, or interviews; I answer those locally.`,
      highlights: [],
      links: ROLE_LINKS[role] ?? ROLE_LINKS.applicant,
      suggestions: prompts.slice(0, 3),
    };
  }

  return clarifyReply(role, firstName, classification);
}
