import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

// Open, 교체됨, PR 머지됨, 관리자
const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        open: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
        replaced: "bg-muted text-muted-foreground",
        merged: "bg-violet-500/15 text-violet-700 dark:text-violet-400",
        admin: "bg-primary text-primary-foreground",
      },
    },
    defaultVariants: { variant: "open" },
  },
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
