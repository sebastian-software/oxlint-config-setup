import { useEffect, useState } from "react";

export function Widget({ active, value }) {
  if (active) useState(0);
  useEffect(() => { document.title = value; }, []);
  return <img alt={value} />;
}

export function Counter() {
  const [state] = useState({ count: 0 });
  state.count += 1;
  return <span>{state.count}</span>;
}
