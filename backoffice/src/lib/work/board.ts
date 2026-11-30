import type { Member, Task } from "../data/types";
import { dueOf, ON_HOLD } from "./rules";
import type { WorkTask } from "./types";

// 진행 현황 columns: one per Notion 진행상태, in the order work moves. 보류 is left out, as on the home screen.
export const BOARD_STATUSES = ["준비", "지연", "진행중", "대기(회신)", "결과대기", "완료"] as const;

// Notion's "in progress" group, counted as 진행 중 on 팀 현황.
export const IN_PROGRESS = ["진행중", "대기(회신)", "결과대기"];

// Notion tasks → the shape the board screens use (assignee names become member ids; 보류 dropped).
export function toBoardTasks(tasks: WorkTask[], members: Member[]): Task[] {
  const idOf = new Map(members.map((m) => [m.name, m.id]));
  return tasks
    .filter((t) => t.status !== ON_HOLD)
    .map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      important: t.important,
      assigneeIds: t.assignees.map((name) => idOf.get(name)).filter((id): id is string => !!id),
      start: t.start,
      due: dueOf(t),
      category: t.category,
      kind: t.kind,
      parentId: t.parentIds[0],
      memo: t.memo,
      partner: t.partner,
      update: t.update,
      notionUrl: t.url,
    }));
}

// Filter options from the data itself, so new Notion values appear without a code change.
export const valuesOf = (tasks: Task[], key: "category" | "kind") =>
  [...new Set(tasks.map((t) => t[key]).filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, "ko"));
