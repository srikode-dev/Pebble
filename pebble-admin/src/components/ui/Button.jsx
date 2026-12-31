const STYLES = {
  main: "bg-river text-white disabled:bg-stone disabled:text-muted",
  quiet: "bg-stone text-ink",
};

export default function Button({ look = "main", className = "", ...buttonProps }) {
  return (
    <button {...buttonProps} className={`h-14 w-full shrink-0 rounded-full text-[17px] font-extrabold ${STYLES[look]} ${className}`} />
  );
}
