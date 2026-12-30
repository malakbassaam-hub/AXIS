// A profile filters complete recorded runs. It never rewrites payloads or expectations.
import type { Evidence, Run } from './types.ts';
export const isEnglishScenario = (scenario: Run['scenario']): boolean => scenario.startsWith('english-');
export function evidenceProfile(data: Evidence, scenario: Run['scenario']): Evidence {
  const english = isEnglishScenario(scenario);
  const runs = data.runs.filter(run => isEnglishScenario(run.scenario) === english);
  return { ...data, runs, coverage: { ...data.coverage, applicable: runs.filter(run => run.variant === 'baseline').length },
    exportSelection: { profile: english ? 'English demonstration' : 'Original multilingual verification',
      method: 'Complete recorded runs selected by scenario language profile; payloads and checks are unmodified.' } };
}
