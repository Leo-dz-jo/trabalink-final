import { describe, expect, test } from "bun:test";
import { classifyPrompt, matchEntity, type Intent } from "./assistant-intents";

const applicant: Array<[string, Intent]> = [
  ["Hi", "greeting"],
  ["kumusta po", "greeting"],
  ["thanks!", "thanks"],
  ["what can you do?", "help"],
  ["Which open role fits me best?", "best_match"],
  ["What jobs match me", "best_match"],
  ["where should I apply", "best_match"],
  ["recommend a job for me", "best_match"],
  ["What should I improve?", "improve"],
  ["what am I missing", "improve"],
  ["how can I stand out", "improve"],
  ["Status of my applications", "status"],
  ["have I been shortlisted", "status"],
  ["what jobs did I apply to", "status"],
  ["Any unread replies?", "unread"],
  ["did employers reply", "unread"],
  ["any new messages", "unread"],
  ["How does scoring work?", "scoring"],
  ["what does conditionally qualified mean", "scoring"],
  ["why am I not qualified", "improve"],
  ["Help me improve my resume", "resume"],
  ["write me a cover letter", "ai_tools"],
  ["how do interviews work?", "interview"],
  ["how do I prepare for an interview", "interview"],
  ["Who can see my data?", "privacy"],
  ["delete my account", "privacy"],
  ["how do I apply?", "apply_how"],
  ["how do i send an application", "apply_how"],
  ["can I withdraw my application", "apply_how"],
  ["how do I message an employer", "messaging"],
  ["show the job on the map", "location"],
  ["how do I change my password", "account"],
  ["my verification code did not arrive", "account"],
  ["interview practice questions", "ai_tools"],
  ["skill gap roadmap", "ai_tools"],
];

const employer: Array<[string, Intent]> = [
  ["Summarize my pipeline", "pipeline"],
  ["how many applicants do I have", "pipeline"],
  ["who are my best candidates", "top_candidates"],
  ["who should I interview first", "top_candidates"],
  ["Who needs a follow-up?", "followups"],
  ["any pending conditions", "followups"],
  ["How do my job posts look?", "job_posts"],
  ["post a new job", "job_posts"],
  ["Any unread messages?", "unread"],
  ["how do I schedule an interview", "interview"],
  ["add a map to my job", "location"],
  ["how does the score work", "scoring"],
  ["write a job description", "ai_tools"],
];

const admin: Array<[string, Intent]> = [
  ["Give me a moderation overview", "moderation"],
  ["What should I review first?", "moderation"],
  ["How many accounts are suspended?", "moderation"],
  ["overview", "overview"],
  ["how many users are there", "overview"],
];

function run(role: string, table: Array<[string, Intent]>) {
  describe(`${role} intents`, () => {
    for (const [prompt, expected] of table) {
      test(`"${prompt}" -> ${expected}`, () => {
        expect(classifyPrompt(prompt, role).intent).toBe(expected);
      });
    }
  });
}

run("applicant", applicant);
run("employer", employer);
run("admin", admin);

describe("confidence", () => {
  test("gibberish is unknown", () => {
    expect(classifyPrompt("qwerty zxcv", "applicant").intent).toBe("unknown");
  });
  test("role scoping blocks foreign intents", () => {
    expect(classifyPrompt("summarize my pipeline", "applicant").intent).not.toBe("pipeline");
  });
});

describe("entity matching", () => {
  const jobs = [
    { title: "Senior Accountant" },
    { title: "Front Desk Officer" },
    { title: "Junior Web Developer" },
  ];
  test("finds a job by title words", () => {
    expect(matchEntity("am I qualified for the web developer job", jobs, (j) => j.title)?.title).toBe(
      "Junior Web Developer",
    );
  });
  test("ignores generic words", () => {
    expect(matchEntity("what is my best role", jobs, (j) => j.title)).toBeUndefined();
  });
});
