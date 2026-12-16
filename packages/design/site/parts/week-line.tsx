/**
 * The big week line of a page with no hero: a label and an optional number in the red accent.
 * It takes no file read, so a client component can render it.
 * Use it when: a page with no hero needs the big week line.
 * Do not use it when: the page has a hero. Use `Hero`.
 */

export function WeekLine({ label, number }: { label: string; number?: number }) {
  return (
    <div className="text-headline leading-none font-black tracking-tight">
      {number === undefined ? (
        label
      ) : (
        <>
          {`${label} `}
          <span className="text-accent">{number}</span>
        </>
      )}
    </div>
  );
}
