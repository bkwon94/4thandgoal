/**
 * The team name, as a link to the manager page when the season has one.
 * The page passes the href, so the part holds no route format.
 * Use it when: a team name links to its manager page when the season has one.
 * Do not use it when: the text is not a team name.
 */
export function TeamName({ name, href }: { name: string; href: string | null }) {
  if (href === null) return name;
  return (
    <a
      href={href}
      className="hover-fine:underline relative z-1 text-inherit no-underline underline-offset-2"
    >
      {name}
    </a>
  );
}
