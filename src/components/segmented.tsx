"use client";

// One choice from a few, as a pill-shaped radio group (onboarding and the home page's calculator).
export function Segmented<T extends string>(p: {
  legend: string;
  name: string;
  value: T | null;
  options: readonly { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink-2">{p.legend}</legend>
      <div className="mt-1.5 grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-mist p-1">
        {p.options.map((o) => (
          <label key={o.id} className="cursor-pointer">
            <input type="radio" name={p.name} checked={p.value === o.id} onChange={() => p.onChange(o.id)} className="peer sr-only" />
            <span className="flex h-10 items-center justify-center rounded-full px-2 text-center text-[14px] leading-tight text-ink-2 transition peer-checked:bg-paper peer-checked:font-semibold peer-checked:text-ink peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-ink">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
