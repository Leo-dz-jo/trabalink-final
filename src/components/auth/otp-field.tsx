import { OTPInput, OTPInputContext } from "input-otp";
import { AnimatePresence, motion } from "framer-motion";
import { useContext } from "react";
import { cn } from "@/lib/utils";

export type OtpStatus = "idle" | "error" | "success";

function Slot({
  index,
  status,
  total,
}: {
  index: number;
  status: OtpStatus;
  total: number;
}) {
  const context = useContext(OTPInputContext);
  const { char, isActive, hasFakeCaret } = context.slots[index] ?? {};
  const filled = Boolean(char);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.85 }}
      animate={
        status === "success"
          ? { opacity: 1, y: [0, -10, 0], scale: [1, 1.12, 1] }
          : { opacity: 1, y: 0, scale: isActive ? 1.06 : 1 }
      }
      transition={
        status === "success"
          ? { duration: 0.5, delay: index * 0.07 }
          : { type: "spring", stiffness: 420, damping: 24, delay: status === "idle" && !filled ? index * 0.045 : 0 }
      }
      className={cn(
        "relative flex size-11 items-center justify-center overflow-hidden rounded-xl border bg-card font-display text-lg font-semibold sm:size-12",
        "transition-colors duration-200",
        status === "error" && "border-unqualified bg-unqualified-soft text-unqualified",
        status === "success" && "border-qualified bg-qualified-soft text-qualified",
        status === "idle" && (isActive ? "border-gold ring-4 ring-gold/20" : filled ? "border-primary/50" : "border-border"),
      )}
      style={{ zIndex: total - index }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {char && (
          <motion.span
            key={char + index}
            initial={{ y: -16, opacity: 0, scale: 0.4, rotate: -12 }}
            animate={{ y: 0, opacity: 1, scale: 1, rotate: 0 }}
            exit={{ y: 14, opacity: 0, scale: 0.6 }}
            transition={{ type: "spring", stiffness: 560, damping: 22 }}
          >
            {char}
          </motion.span>
        )}
      </AnimatePresence>
      {hasFakeCaret && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="h-5 w-0.5 animate-pulse rounded bg-gold" />
        </span>
      )}
      <motion.span
        className="pointer-events-none absolute inset-x-2 bottom-1 h-0.5 origin-left rounded bg-gold"
        initial={false}
        animate={{ scaleX: filled && status === "idle" ? 1 : 0 }}
        transition={{ duration: 0.25 }}
      />
    </motion.div>
  );
}

/** Six-digit verification input with typing, error, and success animation. */
export function OtpField({
  value,
  onChange,
  disabled,
  status = "idle",
  length = 6,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  status?: OtpStatus;
  length?: number;
  autoFocus?: boolean;
}) {
  return (
    <div className={cn(status === "error" && "shake")} key={status === "error" ? "err" : "ok"}>
      <OTPInput
        value={value}
        onChange={onChange}
        maxLength={length}
        disabled={disabled}
        autoFocus={autoFocus}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        aria-label={`${length} digit verification code`}
        containerClassName="flex items-center justify-center gap-2 sm:gap-2.5 has-disabled:opacity-60"
        render={({ slots }) => (
          <>
            {slots.map((_, index) => (
              <Slot key={index} index={index} status={status} total={length} />
            ))}
          </>
        )}
      />
    </div>
  );
}
