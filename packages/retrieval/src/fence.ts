// Fenced code blocks: ``` or ~~~ (3 or more), indented by at most 3 spaces.
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

// Call the returned function once per line, in order. It says if the line
// belongs to a code block (the fence lines included).
// A block opened with ``` closes only with ``` (at least as long), and the
// same for ~~~. So a ~~~ line inside a ``` block is just code.
export function fenceTracker(): (line: string) => boolean {
  let open: string | null = null;

  return (line) => {
    const marker = FENCE.exec(line)?.[1];
    if (open === null) {
      open = marker ?? null;
      return open !== null;
    }
    const closes =
      marker !== undefined &&
      marker[0] === open[0] &&
      marker.length >= open.length &&
      line.trim() === marker;
    if (closes) open = null;
    return true;
  };
}
