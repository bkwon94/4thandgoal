export const managerHrefFrom = (managersHref: string, rosterId: number) =>
  `${managersHref}${rosterId}/`;
export const managerHrefOrNull = (managersHref: string | null, rosterId: number) =>
  managersHref === null ? null : managerHrefFrom(managersHref, rosterId);
