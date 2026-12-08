import { cn } from "../lib/utils";

interface HeaderHtmlProps {
  title: string;
  className?: string;
}

export const HeaderHtml = ({ title, className }: HeaderHtmlProps) => (
  <>
    <h1
      class={cn("hidden p-5 text-start text-4xl font-bold md:block", className)}
    >
      {title}
    </h1>
  </>
);
