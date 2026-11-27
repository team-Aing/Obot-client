import { cn } from "cn";

// 검정 코드 박스 (.env, POST …)
function CodeBlock({
  className,
  children,
  ...props
}: React.ComponentProps<"pre">) {
  return (
    <pre
      data-slot="code-block"
      className={cn(
        "overflow-x-auto rounded-lg bg-[#16181D] p-4 font-mono text-sm leading-6 text-white",
        className,
      )}
      {...props}
    >
      <code>{children}</code>
    </pre>
  );
}

export { CodeBlock };
