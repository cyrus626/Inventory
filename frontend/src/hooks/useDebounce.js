import { useEffect, useState } from "react";

// Returns `value`, but only after it has stopped changing for `delay` ms.
// This stops the search from calling the API on every single keystroke.
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}