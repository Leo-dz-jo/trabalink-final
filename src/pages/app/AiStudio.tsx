import { AnimatePresence, motion } from "framer-motion";
import { useQuery } from "convex/react";
import {
  CalendarCheck,
  Check,
  Clipboard,
  FileText,
  Map as MapIcon,
  MessageCircleQuestion,
  PenLine,
  Route as RouteIcon,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useViewer } from "@/hooks/use-viewer";
import {
  draftJobPost,
  interviewSet,
  jobDraftToText,
  skillRoadmap,
  writeCoverLetter,
  type Tone,
} from "@/lib/ai-studio";
import { cn } from "@/lib/utils";

type ToolId = "letter" | "interview" | "roadmap" | "jobpost";

const APPLICANT_TOOLS: Array<{ id: ToolId; label: string; hint: string; icon: typeof PenLine }> = [
  { id: "letter", label: "Cover letter", hint: "Drafted from your profile and a role", icon: PenLine },
  { id: "interview", label: "Interview coach", hint: "Practice questions for a role", icon: MessageCircleQuestion },
  { id: "roadmap", label: "Skill roadmap", hint: "A short plan for your gaps", icon: RouteIcon },
];

const EMPLOYER_TOOLS: typeof APPLICANT_TOOLS = [
  { id: "jobpost", label: "Job post writer", hint: "Draft a post from a title", icon: WandSparkles },
];

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-8 rounded-full text-xs"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          toast.success("Copied to clipboard.");
          window.setTimeout(() => setDone(false), 1800);
        } catch {
          toast.error("Your browser blocked clipboard access.");
        }
      }}
    >
      {done ? <Check className="size-3.5" /> : <Clipboard className="size-3.5" />} {done ? "Copied" : label}
    </Button>
  );
}

function Block({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-xl border border-border/70 bg-card p-4">
      <h3 className="font-display text-[13px] font-semibold">{title}</h3>
      <ul className="mt-2.5 space-y-2">
        {items.map((item, index) => (
          <motion.li
            key={item}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className="flex gap-2.5 text-[13px] leading-relaxed text-foreground/85"
          >
            <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-gold" />
            {item}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

export default function AiStudio() {
  const { viewer } = useViewer();
  const isEmployer = viewer?.user.role === "employer";
  const tools = isEmployer ? EMPLOYER_TOOLS : APPLICANT_TOOLS;
  const [tool, setTool] = useState<ToolId>(isEmployer ? "jobpost" : "letter");

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
            AI Studio
          </p>
          <h1 className="font-display text-2xl leading-tight font-bold sm:text-[1.7rem]">
            Drafts built from your own evidence
          </h1>
        </div>
        {!isEmployer && (
          <Button asChild variant="outline" size="sm" className="h-9 rounded-full text-xs">
            <Link to="/app/resume">
              <FileText className="size-3.5" /> Resume AI
            </Link>
          </Button>
        )}
      </header>

      <div className="grid gap-4 lg:grid-cols-[15rem_1fr]">
        <nav aria-label="AI tools" className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
          {tools.map((item) => {
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTool(item.id)}
                className={cn(
                  "relative flex min-w-44 flex-1 items-start gap-3 rounded-xl border p-3 text-left lg:min-w-0",
                  active ? "border-gold/60" : "border-border/70 bg-card hover:border-gold/40",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="studio-tool"
                    className="absolute inset-0 rounded-xl bg-gold-soft/70 dark:bg-gold/10"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <item.icon className="size-4" />
                </span>
                <span className="relative">
                  <span className="block font-display text-[13px] font-semibold">{item.label}</span>
                  <span className="block text-[11px] leading-snug text-muted-foreground">{item.hint}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <AnimatePresence mode="wait">
          <motion.section
            key={tool}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="min-w-0"
          >
            {tool === "letter" && <LetterTool />}
            {tool === "interview" && <InterviewTool />}
            {tool === "roadmap" && <RoadmapTool />}
            {tool === "jobpost" && <JobPostTool />}
          </motion.section>
        </AnimatePresence>
      </div>
    </div>
  );
}

function RolePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const jobs = useQuery(api.jobs.listOpen, {});
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-10 w-full rounded-xl">
        <SelectValue placeholder={jobs === undefined ? "Loading roles" : "Choose an open role"} />
      </SelectTrigger>
      <SelectContent>
        {(jobs ?? []).map((job) => (
          <SelectItem key={job._id} value={job._id}>
            {job.title} · {job.company.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function LetterTool() {
  const { viewer } = useViewer();
  const jobs = useQuery(api.jobs.listOpen, {});
  const [jobId, setJobId] = useState("");
  const [tone, setTone] = useState<Tone>("professional");
  const [edited, setEdited] = useState<string | null>(null);
  const job = jobs?.find((entry) => entry._id === jobId);
  const review = useQuery(
    api.resume.review,
    jobId ? { jobId: jobId as Id<"jobs"> } : "skip",
  );
  const profile = viewer?.applicant;

  const draft = useMemo(() => {
    if (!job || !profile) return "";
    const matched = review && review.ready ? (review.keywords?.matched ?? []) : [];
    return writeCoverLetter({
      name: profile.fullName,
      jobTitle: job.title,
      company: job.company.name,
      matchedSkills: matched,
      latestRole: profile.experience[0]
        ? { title: profile.experience[0].title, company: profile.experience[0].company }
        : undefined,
      education: profile.education[0]
        ? { course: profile.education[0].course, school: profile.education[0].school }
        : undefined,
      isFreshGrad: profile.isFreshGrad,
      tone,
    });
  }, [job, profile, review, tone]);

  if (!profile) {
    return <NeedProfile />;
  }

  const text = edited ?? draft;
  return (
    <div className="space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-[1fr_12rem]">
        <RolePicker
          value={jobId}
          onChange={(value) => {
            setJobId(value);
            setEdited(null);
          }}
        />
        <Select
          value={tone}
          onValueChange={(value) => {
            setTone(value as Tone);
            setEdited(null);
          }}
        >
          <SelectTrigger className="h-10 rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="professional">Professional</SelectItem>
            <SelectItem value="warm">Warm</SelectItem>
            <SelectItem value="concise">Concise</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {!job ? (
        <Placeholder icon={PenLine} text="Choose a role to draft a cover letter from your profile." />
      ) : (
        <div className="rounded-xl border border-border/70 bg-card p-3">
          <Textarea
            value={text}
            onChange={(event) => setEdited(event.target.value)}
            rows={14}
            className="resize-y border-0 bg-transparent text-[13px] leading-relaxed shadow-none focus-visible:ring-0"
            aria-label="Cover letter draft"
          />
          <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
            <p className="text-[11px] text-muted-foreground">
              Edit freely. Only claims from your profile are included.
            </p>
            <CopyButton text={text} />
          </div>
        </div>
      )}
    </div>
  );
}

function InterviewTool() {
  const jobs = useQuery(api.jobs.listOpen, {});
  const [jobId, setJobId] = useState("");
  const job = jobs?.find((entry) => entry._id === jobId);
  const set = useMemo(
    () =>
      job
        ? interviewSet({
            jobTitle: job.title,
            skills: job.requirements
              .filter((item) => item.type === "MANDATORY")
              .map((item) => item.matchValue?.trim() || item.label),
            isEntryLevel: job.isEntryLevel,
          })
        : null,
    [job],
  );
  return (
    <div className="space-y-3">
      <RolePicker value={jobId} onChange={setJobId} />
      {!set ? (
        <Placeholder icon={MessageCircleQuestion} text="Choose a role to get practice questions built from its requirements." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          <Block title="Behavioral" items={set.behavioral} />
          <Block title="Role skills" items={set.technical} />
          <Block title="Situational" items={set.situational} />
          <Block title="Questions to ask them" items={set.askThem} />
          <div className="md:col-span-2">
            <Block title="Preparation tips" items={set.tips} />
          </div>
        </div>
      )}
    </div>
  );
}

function RoadmapTool() {
  const [jobId, setJobId] = useState("");
  const { viewer } = useViewer();
  const jobs = useQuery(api.jobs.listOpen, {});
  const job = jobs?.find((entry) => entry._id === jobId);
  const review = useQuery(
    api.resume.review,
    jobId ? { jobId: jobId as Id<"jobs"> } : "skip",
  );
  const steps = useMemo(() => {
    if (!job || !review || !review.ready) return [];
    const mandatory = new Set(
      job.requirements
        .filter((item) => item.type === "MANDATORY")
        .map((item) => (item.matchValue?.trim() || item.label).toLowerCase()),
    );
    return skillRoadmap(
      (review.keywords?.missing ?? []).map((label) => ({
        label,
        mandatory: mandatory.has(label.toLowerCase()),
      })),
    );
  }, [job, review]);

  if (!viewer?.applicant) return <NeedProfile />;

  return (
    <div className="space-y-3">
      <RolePicker value={jobId} onChange={setJobId} />
      {!job ? (
        <Placeholder icon={RouteIcon} text="Choose a target role and get a plan that closes your gaps." />
      ) : steps.length === 0 ? (
        <Placeholder icon={Sparkles} text="No gaps found. Your profile already covers this role's requirements." />
      ) : (
        <ol className="space-y-2.5">
          {steps.map((step, index) => (
            <motion.li
              key={step.focus}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="flex gap-3 rounded-xl border border-border/70 bg-card p-4"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-display text-xs font-bold text-primary-foreground">
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wide text-gold-ink uppercase">
                  {step.week}
                </p>
                <h3 className="font-display text-sm font-semibold">{step.focus}</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-foreground/85">{step.action}</p>
                <p className="mt-1 flex items-start gap-1.5 text-[12px] text-muted-foreground">
                  <CalendarCheck className="mt-0.5 size-3.5 shrink-0" /> {step.proof}
                </p>
              </div>
            </motion.li>
          ))}
        </ol>
      )}
    </div>
  );
}

function JobPostTool() {
  const { viewer } = useViewer();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [entry, setEntry] = useState(false);
  const [remote, setRemote] = useState(false);
  const company = viewer?.employer?.companyName ?? "Our team";
  const draft = useMemo(
    () => (title.trim().length > 2 ? draftJobPost({ title: title.trim(), company, entryLevel: entry, remote }) : null),
    [title, company, entry, remote],
  );
  return (
    <div className="space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-[1fr_auto_auto]">
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Job title, for example Accountant"
          className="h-10 rounded-xl"
          maxLength={80}
        />
        {[
          { label: "Entry level", value: entry, set: setEntry },
          { label: "Remote", value: remote, set: setRemote },
        ].map((toggle) => (
          <button
            key={toggle.label}
            type="button"
            aria-pressed={toggle.value}
            onClick={() => toggle.set(!toggle.value)}
            className={cn(
              "h-10 rounded-xl border px-4 text-xs font-semibold transition-colors",
              toggle.value ? "border-gold bg-gold-soft text-gold-ink dark:bg-gold/15 dark:text-gold" : "border-border bg-card text-muted-foreground",
            )}
          >
            {toggle.label}
          </button>
        ))}
      </div>
      {!draft ? (
        <Placeholder icon={WandSparkles} text="Type a job title to draft the post, duties, and requirements." />
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl border border-border/70 bg-card p-4 text-[13px] leading-relaxed">
            {draft.summary}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Block title="What you will do" items={draft.duties} />
            <div className="space-y-3">
              <Block title="Mandatory" items={draft.mandatory} />
              <Block title="Preferred" items={draft.preferred} />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <CopyButton text={jobDraftToText(draft)} label="Copy draft" />
            <Button
              type="button"
              size="sm"
              className="h-8 rounded-full text-xs"
              onClick={() =>
                navigate("/app/employer/jobs/new", {
                  state: { aiDraft: { title: title.trim(), entryLevel: entry, remote, description: jobDraftToText(draft), mandatory: draft.mandatory, preferred: draft.preferred } },
                })
              }
            >
              <MapIcon className="size-3.5" /> Use in a new post
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Placeholder({ icon: Icon, text }: { icon: typeof PenLine; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card/60 px-4 py-10 text-center">
      <span className="float-slow flex size-10 items-center justify-center rounded-full bg-gold-soft text-gold-ink dark:bg-gold/15 dark:text-gold">
        <Icon className="size-5" />
      </span>
      <p className="max-w-xs text-[13px] text-muted-foreground">{text}</p>
    </div>
  );
}

function NeedProfile() {
  return (
    <div className="rounded-xl border border-border/70 bg-card p-6 text-center">
      <p className="font-display text-sm font-semibold">Complete your profile first</p>
      <p className="mt-1 text-[13px] text-muted-foreground">
        Drafts are built from your skills, education, and experience.
      </p>
      <Button asChild size="sm" className="mt-3 rounded-full text-xs">
        <Link to="/app/profile">Open profile</Link>
      </Button>
    </div>
  );
}
