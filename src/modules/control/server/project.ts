import 'server-only';
import { cache } from 'react';
import type { StaffContext } from '@/modules/auth/server';
import type { CheckKey } from '../domain/labels';
import type { ControlMilestone } from '../domain/milestones';
import { sortMilestones } from '../domain/milestones';
import type { CheckResult } from '../domain/opening-checks';
import type { ControlTask } from '../domain/work';
import { listMilestones, listTasks } from './admin';
import { loadOpeningChecks } from './opening';

export type ProjectData = {
  tasks: ControlTask[];
  milestones: ControlMilestone[];
  checks: Map<CheckKey, CheckResult>;
};

/**
 * Tareas, hitos (ordenados) y comprobaciones, una vez por petición: el
 * Resumen, Hoy, Hitos y Tareas leen lo mismo.
 */
export const loadProject = cache(
  async (supabase: StaffContext['supabase']): Promise<ProjectData> => {
    const [tasks, milestones, checks] = await Promise.all([
      listTasks(supabase),
      listMilestones(supabase),
      loadOpeningChecks(supabase, new Date()),
    ]);
    return { tasks, milestones: sortMilestones(milestones), checks };
  },
);
