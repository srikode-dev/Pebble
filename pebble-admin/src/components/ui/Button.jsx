const STYLES = {
  main: "bg-river text-white shadow-[0_6px_18px_-4px_rgba(29,86,82,0.42)] hover:brightness-110 disabled:bg-stone disabled:text-muted disabled:shadow-none",
  quiet: "border border-ink/[0.06] bg-stone/80 text-ink hover:bg-stone disabled:text-muted",
};

export default function Button({ look = "main", className = "", ...buttonProps }) {
  return (
    <button
      {...buttonProps}
      className={`h-14 w-full shrink-0 rounded-full text-[17px] font-extrabold transition-all duration-150 active:scale-[0.985] disabled:cursor-not-allowed disabled:active:scale-100 ${STYLES[look]} ${className}`}
    />
  );
}
