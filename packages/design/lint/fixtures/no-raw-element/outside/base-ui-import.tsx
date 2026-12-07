/**
 * A lint fixture: a file outside the ui folder that imports a Base UI part.
 * The element rule test expects design(no-raw-element) to fail the import at line 5.
 */
import { Button } from "@base-ui/react/button";

export function Part() {
  return <Button>Go</Button>;
}
