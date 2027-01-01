import { useProjectEffect, useTeamEffect, useOtherEffect } from "./hooks";

export function useTitle(value) {
  useProjectEffect(() => { document.title = value; }, []);
  useTeamEffect(() => { document.title = value; }, []);
  useOtherEffect(() => { document.title = value; }, []);
  useProjectEffect(() => { document.title = value; }, [value]);
}
