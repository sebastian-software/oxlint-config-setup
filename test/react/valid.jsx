import { useEffect, useState } from "react";

export function Widget({ value }) {
  const [state] = useState({ count: 0 });
  useEffect(() => { document.title = value; }, [value]);
  return <span>{state.count}</span>;
}
