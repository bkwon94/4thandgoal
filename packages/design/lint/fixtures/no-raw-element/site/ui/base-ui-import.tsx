/**
 * A lint fixture: a file in a copy of the ui folder that imports a Base UI part.
 * Base UI left the repo, so the element rule fails the import in the ui folder too, at line 5.
 */
import { Popover } from "@base-ui/react/popover";

export const Part = Popover.Root;
