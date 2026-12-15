"use client";

import { Dialog } from "@base-ui/react/dialog";
import { cn } from "cn";

// Figma "Modal": 흰 카드 r20 · 그림자 · 딤(#111 45%). 너비는 440(확인) / 520(입력)
export function Modal({
  open,
  onOpenChange,
  width = 440,
  title,
  description,
  icon,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  width?: 440 | 480 | 520;
  title: string;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-app-dim" />
        <Dialog.Popup
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-[20px] bg-app-surface px-7 pt-7 pb-6 drop-shadow-[0px_24px_30px_rgba(0,0,0,0.18)] outline-none",
            { 440: "max-w-[440px]", 480: "max-w-[480px]", 520: "max-w-[520px]" }[width],
          )}
        >
          {icon}
          <div className="flex flex-col gap-2">
            <Dialog.Title className="text-[21px] leading-[1.4] font-bold tracking-[-0.21px] text-app-text">
              {title}
            </Dialog.Title>
            {description && (
              <Dialog.Description className="text-[15px] leading-[1.6] text-app-body">
                {description}
              </Dialog.Description>
            )}
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const BUTTON_STYLE = {
  primary: "bg-app-btn text-white",
  secondary: "bg-app-soft text-app-title",
  dark: "bg-app-btn-alt text-white",
  danger: "bg-app-danger-btn text-white",
  accent: "bg-app-accent text-white",
} as const;

// Figma "Button/primary · secondary · danger" (높이 48 · r10 · 15 SemiBold)
export function ModalButton({
  variant = "primary",
  className,
  ...props
}: React.ComponentProps<"button"> & { variant?: keyof typeof BUTTON_STYLE }) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-12 flex-1 items-center justify-center rounded-[10px] px-6 text-[15px] leading-[1.4] font-semibold disabled:opacity-40",
        BUTTON_STYLE[variant],
        className,
      )}
      {...props}
    />
  );
}

export function ModalActions({ children }: { children: React.ReactNode }) {
  return <div className="flex w-full gap-2">{children}</div>;
}
