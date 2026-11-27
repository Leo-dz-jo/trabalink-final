import { describe, expect, test } from "bun:test";
import { draftJobPost, interviewSet, skillRoadmap, writeCoverLetter } from "./ai-studio";

describe("ai studio", () => {
  test("cover letter only states supplied facts", () => {
    const letter = writeCoverLetter({
      name: "Leo",
      jobTitle: "Web Developer",
      company: "Acme",
      matchedSkills: ["React", "Git"],
      tone: "professional",
    });
    expect(letter).toContain("React and Git");
    expect(letter).not.toContain("years of experience");
  });
  test("interview set covers each skill", () => {
    const set = interviewSet({ jobTitle: "Accountant", skills: ["Excel", "Payroll"], isEntryLevel: true });
    expect(set.technical).toHaveLength(2);
  });
  test("roadmap puts mandatory gaps first", () => {
    const steps = skillRoadmap([
      { label: "Docker", mandatory: false },
      { label: "SQL", mandatory: true },
    ]);
    expect(steps[0].focus).toBe("SQL");
  });
  test("entry level drafts skip experience demands", () => {
    const draft = draftJobPost({ title: "Customer Support", company: "X", entryLevel: true, remote: true });
    expect(draft.summary).toContain("Fresh graduates");
  });
});
