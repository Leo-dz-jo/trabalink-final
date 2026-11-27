import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import {
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChevronDown,
  Compass,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  UserRound,
  WandSparkles,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { BrandLockup } from "@/components/brand/brand";
import { Copilot } from "@/components/assistant/copilot";
import { ChangePasswordDialog } from "@/components/auth/change-password-dialog";
import { NotificationsBell } from "@/components/notifications/notifications-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { useViewer } from "@/hooks/use-viewer";
import { isDemoEmail } from "@/lib/demo";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: number;
}

const applicantNav: NavItem[] = [
  { to: "/app", label: "Feed", icon: LayoutDashboard, end: true },
  { to: "/app/jobs", label: "Roles", icon: Compass },
  { to: "/app/interviews", label: "Interviews", icon: CalendarDays },
  { to: "/app/applications", label: "Applications", icon: FileText },
  { to: "/app/messages", label: "Messages", icon: MessageSquare },
  { to: "/app/resume", label: "Resume AI", icon: Sparkles },
  { to: "/app/studio", label: "AI Studio", icon: WandSparkles },
];

const employerNav: NavItem[] = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/app/employer/jobs", label: "Job posts", icon: BriefcaseBusiness },
  { to: "/app/employer/pipeline", label: "Pipeline", icon: Users },
  { to: "/app/interviews", label: "Interviews", icon: CalendarDays },
  { to: "/app/messages", label: "Messages", icon: MessageSquare },
  { to: "/app/studio", label: "AI Studio", icon: WandSparkles },
  { to: "/app/profile", label: "Company", icon: Building2 },
];

const adminNav: NavItem[] = [
  { to: "/app/admin", label: "Overview", icon: ShieldCheck, end: true },
  { to: "/app/admin/users", label: "Accounts", icon: Users },
  { to: "/app/admin/jobs", label: "Job posts", icon: BriefcaseBusiness },
  { to: "/app/jobs", label: "Role catalog", icon: Compass },
];

function IconNavLink({ item }: { item: NavItem }) {
  const [hovered, setHovered] = useState(false);
  return (
    <NavLink
      to={item.to}
      end={item.end}
      aria-label={item.label}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className="relative flex size-10 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="app-nav-active"
              className="absolute inset-0 rounded-full bg-primary shadow-[0_8px_20px_-8px_rgba(10,33,54,0.75)]"
              transition={{ type: "spring", stiffness: 460, damping: 32 }}
            />
          )}
          <motion.span
            className="relative z-10 flex"
            animate={{ scale: hovered ? 1.18 : 1, y: hovered && !isActive ? -2 : 0 }}
            whileTap={{ scale: 0.86 }}
            transition={{ type: "spring", stiffness: 520, damping: 22 }}
          >
            <item.icon
              className={cn(
                "size-[18px] transition-colors",
                isActive ? "text-primary-foreground" : "text-muted-foreground",
                hovered && !isActive && "text-foreground",
              )}
              strokeWidth={isActive ? 2.25 : 1.9}
            />
          </motion.span>
          {Boolean(item.badge) && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-0.5 -right-0.5 z-20 flex min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] leading-4 font-bold text-gold-foreground ring-2 ring-card"
            >
              {item.badge}
            </motion.span>
          )}
          <AnimatePresence>
            {hovered && (
              <motion.span
                initial={{ opacity: 0, y: -4, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.92 }}
                transition={{ duration: 0.16 }}
                className="pointer-events-none absolute top-[calc(100%+10px)] left-1/2 z-30 -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-background shadow-lg"
              >
                {item.label}
              </motion.span>
            )}
          </AnimatePresence>
        </>
      )}
    </NavLink>
  );
}

export function AppShell() {
  const { viewer } = useViewer();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const unread = useQuery(api.conversations.unreadCount);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scrollScale = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 28,
    restDelta: 0.001,
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }
      if (event.altKey && event.key.toLowerCase() === "j") {
        event.preventDefault();
        setAssistantOpen((value) => !value);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isAdmin = viewer?.user.role === "admin";
  const isEmployer = viewer?.user.role === "employer";
  const roleLabel = isAdmin
    ? "Administrator"
    : isEmployer
      ? "Employer"
      : "Applicant";
  const nav = (
    isAdmin ? adminNav : isEmployer ? employerNav : applicantNav
  ).map((item) =>
    item.to === "/app/messages" ? { ...item, badge: unread ?? 0 } : item,
  );
  const name = isAdmin
    ? (viewer?.user.name ?? "Administrator")
    : isEmployer
      ? (viewer?.employer?.companyName ?? viewer?.user.name ?? "Company")
      : (viewer?.applicant?.fullName ?? viewer?.user.name ?? "Applicant");
  const photo = isAdmin
    ? viewer?.user.image
    : isEmployer
      ? viewer?.employer?.logoUrl
      : viewer?.applicant?.photoUrl;

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div className="ambient" aria-hidden="true">
        <span className="ambient-orb ambient-orb-a" />
        <span className="ambient-orb ambient-orb-b" />
        <span className="ambient-orb ambient-orb-c" />
      </div>
      <motion.div
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-gold/80"
        style={{ scaleX: scrollScale }}
        aria-hidden="true"
      />
      <header className="sticky top-0 z-50 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-4 sm:pt-3">
        <div className="relative mx-auto flex h-14 max-w-7xl items-center gap-2 rounded-2xl border border-border/70 bg-card/85 px-2 shadow-[0_1px_2px_rgba(11,34,57,0.05),0_16px_44px_-28px_rgba(11,34,57,0.55)] backdrop-blur-2xl sm:px-3">
          <span
            className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-gold/70 to-transparent"
            aria-hidden="true"
          />
          <BrandLockup to="/app" size="sm" animate />

          <nav
            aria-label="Primary"
            className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-0.5 rounded-full border border-border/60 bg-muted/60 p-1 md:flex"
          >
            {nav.map((item) => (
              <IconNavLink key={item.to} item={item} />
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
            {isEmployer && (
              <Button
                className="hidden h-9 rounded-full px-3.5 text-xs shadow-[0_8px_20px_-12px_rgba(21,58,91,0.8)] sm:inline-flex"
                onClick={() => navigate("/app/employer/jobs/new")}
              >
                <Plus className="size-3.5" /> Post a job
              </Button>
            )}
            <NotificationsBell />
            <ThemeToggle className="size-9 border-border/70 bg-card/60" />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-1 rounded-full border border-border/70 bg-card/70 p-0.5 transition-colors hover:border-gold/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  aria-label="Account menu"
                >
                  <UserAvatar name={name} src={photo} className="size-8" />
                  <ChevronDown className="mr-1 hidden size-3.5 text-muted-foreground xl:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <p className="truncate text-sm font-semibold">{name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {roleLabel} · {viewer?.user.email ?? "Trabalink"}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {isAdmin ? (
                  <DropdownMenuItem onClick={() => navigate("/app/admin")}>
                    <ShieldCheck className="mr-2 size-4" /> Moderation console
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onClick={() => navigate("/app/profile")}>
                    <UserRound className="mr-2 size-4" />{" "}
                    {isEmployer ? "Company profile" : "My profile"}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => navigate("/app/jobs")}>
                  <Compass className="mr-2 size-4" /> Role catalog
                </DropdownMenuItem>
                {isEmployer && (
                  <DropdownMenuItem onClick={() => navigate("/app/employer/jobs/new")}>
                    <Plus className="mr-2 size-4" /> Post a job
                  </DropdownMenuItem>
                )}
                {viewer?.user.email && !isDemoEmail(viewer.user.email) && (
                  <DropdownMenuItem onClick={() => setPasswordOpen(true)}>
                    <KeyRound className="mr-2 size-4" /> Password & security
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 size-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <nav
          aria-label="Primary"
          className="mx-auto mt-1.5 flex w-fit max-w-full items-center justify-center gap-0.5 rounded-full border border-border/60 bg-card/85 p-1 shadow-sm backdrop-blur-xl md:hidden"
        >
          {nav.map((item) => (
            <IconNavLink key={item.to} item={item} />
          ))}
        </nav>
      </header>

      <main className="relative mx-auto w-full max-w-7xl px-3 pt-3 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-5 sm:pt-4 lg:px-6">
        {viewer?.user.suspendedAt && (
          <div className="mb-5 rounded-md border border-unqualified/25 bg-unqualified-soft px-4 py-3 text-xs leading-relaxed text-unqualified">
            <span className="font-bold">This account is suspended.</span> You
            can read your records, but applications, messaging, job posting, and
            profile edits are blocked. Contact the administrator to restore
            access.
          </div>
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -8, filter: "blur(3px)" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="page-stagger"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <Copilot
        key={`${viewer?.user.role ?? "guest"}-${name}`}
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
      />
      {viewer?.user.email && !isDemoEmail(viewer.user.email) && (
        <ChangePasswordDialog
          open={passwordOpen}
          onOpenChange={setPasswordOpen}
          email={viewer.user.email}
        />
      )}
    </div>
  );
}
