import { categoryLook } from "../utils/looks.js";

export default function CategoryPicker({ categories, value, onChange }) {
  return (
    <div className="grid grid-cols-4 gap-x-2 gap-y-2.5">
      {categories.map(({ _id, name, icon }) => {
        const { Icon, className } = categoryLook(icon);
        const isChosen = value === _id;
        return (
          <button
            key={_id}
            type="button"
            aria-pressed={isChosen}
            onClick={() => onChange(_id)}
            className={`flex min-w-0 flex-col items-center gap-1 text-[13px] ${isChosen ? "font-extrabold" : "font-semibold"}`}
          >
            <span className={`pebble flex h-[50px] w-[54px] items-center justify-center ${isChosen ? "bg-river text-white" : className}`}>
              <Icon className="size-6" aria-hidden="true" />
            </span>
            <span className="w-full truncate">{name}</span>
          </button>
        );
      })}
    </div>
  );
}
