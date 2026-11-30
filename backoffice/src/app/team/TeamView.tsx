"use client";

import { useState } from "react";
import Avatar from "@/components/Avatar";
import { SelectDropdown } from "@/components/Dropdown";
import PageHeader from "@/components/PageHeader";
import Segmented from "@/components/Segmented";
import { Unavailable } from "@/components/work/ui";
import type { Task } from "@/lib/data/types";
import { TODAY, addDays, endOfMonth, fullDate, monthOf, startOfWeek } from "@/lib/date";
import { byDue, dueWithin, isOverdue, projectLabel } from "@/lib/tasks";
import { useUser } from "@/lib/user";
import { BOARD_STATUSES, IN_PROGRESS, toBoardTasks } from "@/lib/work/board";
import { useWorkFeed } from "@/lib/work/feed";

type Period = "week" | "last" | "month";

const PERIOD_LABEL: Record<Period, string> = { week: "이번 주", last: "지난주", month: "이번 달" };
const OVERDUE = "마감 지남";

function periodRange(period: Period): [string, string] {
  const weekStart = startOfWeek(TODAY);
  if (period === "week") return [weekStart, addDays(weekStart, 6)];
  if (period === "last") return [addDays(weekStart, -7), addDays(weekStart, -1)];
  const month = monthOf(TODAY);
  return [`${month}-01`, endOfMonth(month)];
}

function Stat({ label, value, alert = false }: { label: string; value: number; alert?: boolean }) {
  return (
    <div>
      <p className="text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${alert ? "text-danger" : ""}`}>
        {value}
        <span className="text-base font-normal">건</span>
      </p>
    </div>
  );
}

export default function TeamView() {
  const { members } = useUser();
  const { feed } = useWorkFeed();
  const header = (
    <PageHeader title="팀 현황" description="담당자별 업무 현황입니다. 한 업무에 담당자가 여러 명이면 각 담당자에게 모두 포함됩니다." />
  );
  if (!feed) return <>{header}<p className="py-20 text-center text-muted">노션을 불러오는 중</p></>;
  if (!feed.notion) return <>{header}<Unavailable source="노션" reason={feed.errors?.notion} /></>;
  return <Team tasks={toBoardTasks(feed.notion.tasks, members)} />;
}

function Team({ tasks }: { tasks: Task[] }) {
  const { members, memberOf } = useUser();
  const [period, setPeriod] = useState<Period>("week");
  // A member whose card was clicked; the table then shows only their tasks. Click again to show everyone.
  const [focus, setFocus] = useState<string>();
  const [state, setState] = useState("all");

  const [start, end] = periodRange(period);
  const label = PERIOD_LABEL[period];
  const dueInPeriod = tasks.filter((task) => dueWithin(task, start, end));
  const listed = tasks.filter((task) => dueWithin(task, start, end) || isOverdue(task)).sort(byDue);

  // One row per assignee, since a task with several assignees counts for each of them.
  const rows = listed
    .flatMap((task) => (task.assigneeIds.length ? task.assigneeIds : [""]).map((assigneeId) => ({ task, assigneeId })))
    .filter(({ assigneeId }) => !focus || assigneeId === focus)
    .filter(({ task }) => state === "all" || (state === OVERDUE ? isOverdue(task) : task.status === state));
  // Grouped by person in team order (정미경 → 김민주 → 김진), then 미지정; each group stays in deadline order.
  const groups = [...members.map((m) => m.id), ""]
    .map((id) => ({ id, rows: rows.filter((row) => row.assigneeId === id) }))
    .filter((group) => group.rows.length > 0);

  return (
    <>
      <PageHeader
        title="팀 현황"
        description="담당자별 업무 현황입니다. 한 업무에 담당자가 여러 명이면 각 담당자에게 모두 포함됩니다."
        actions={
          <Segmented
            options={(Object.keys(PERIOD_LABEL) as Period[]).map((value) => ({ value, label: PERIOD_LABEL[value] }))}
            value={period}
            onChange={setPeriod}
          />
        }
      />

      <div className="mb-5 grid grid-cols-3 gap-5">
        {members.map((member) => {
          const own = (list: Task[]) => list.filter((task) => task.assigneeIds.includes(member.id));
          const overdue = own(tasks).filter(isOverdue).length;
          const selected = focus === member.id;
          return (
            <button
              key={member.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setFocus(selected ? undefined : member.id)}
              className={`rounded-xl border-2 bg-white px-6 py-5 text-left transition ${selected ? "border-ink" : "border-line hover:border-faint"} ${focus && !selected ? "opacity-50" : ""}`}
            >
              <div className="flex items-center gap-3">
                <Avatar label={member.short} size="lg" />
                <div>
                  <p className="text-base font-bold">{member.name}</p>
                  <p className="text-muted">{member.role}</p>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2">
                <Stat label="진행 중" value={own(tasks).filter((task) => IN_PROGRESS.includes(task.status)).length} />
                <Stat label={`${label} 마감`} value={own(dueInPeriod).length} />
                <Stat label="마감 지남" value={overdue} alert={overdue > 0} />
              </div>
            </button>
          );
        })}
      </div>

      <section className="rounded-xl border border-line bg-white">
        <div className="flex items-center justify-between px-6 py-4">
          <h2 className="text-base font-bold">
            {focus ? `${memberOf(focus)?.name} · ` : ""}
            {label} 마감·마감 지난 업무
          </h2>
          <div className="flex items-center gap-2">
            {focus ? (
              <button type="button" onClick={() => setFocus(undefined)} className="text-sm text-muted hover:text-ink">
                전체 보기
              </button>
            ) : (
              <span className="text-sm text-muted">위 카드를 누르면 그 사람 업무만 봅니다</span>
            )}
            <SelectDropdown
              label="진행상태"
              value={state}
              options={[
                { value: "all", label: "전체" },
                ...BOARD_STATUSES.map((value) => ({ value, label: value })),
                { value: OVERDUE, label: OVERDUE },
              ]}
              onChange={setState}
            />
          </div>
        </div>
        <table className="w-full text-left">
          <thead className="text-muted">
            <tr className="border-t border-line">
              <th className="px-6 py-3 font-normal">업무</th>
              <th className="w-[24%] px-6 py-3 font-normal">프로젝트·카테고리</th>
              <th className="w-[15%] px-6 py-3 font-normal">마감일</th>
              <th className="w-[16%] px-6 py-3 font-normal">진행상태</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => [
              <tr key={`group-${group.id}`} className="border-t border-line bg-soft">
                <td colSpan={4} className={`px-6 py-2 text-sm font-bold ${group.id ? "" : "text-danger"}`}>
                  {memberOf(group.id)?.name ?? "미지정"} <span className="font-normal text-muted">{group.rows.length}건</span>
                </td>
              </tr>,
              ...group.rows.map(({ task, assigneeId }) => (
              <tr key={`${task.id}-${assigneeId}`} className="border-t border-line">
                <td className="px-6 py-3.5">
                  <a href={task.notionUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {task.title}
                  </a>
                </td>
                <td className="px-6 py-3.5 text-muted">{projectLabel(task, tasks)}</td>
                <td className="px-6 py-3.5 text-muted">{task.due && fullDate(task.due)}</td>
                <td className={`px-6 py-3.5 ${isOverdue(task) ? "text-danger" : ""}`}>
                  {task.status}
                  {isOverdue(task) && ` · ${OVERDUE}`}
                </td>
              </tr>
              )),
            ])}
            {rows.length === 0 && (
              <tr className="border-t border-line">
                <td colSpan={4} className="px-6 py-10 text-center text-muted">
                  해당 업무 없음
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
      <p className="mt-3 text-sm text-muted">진행 중은 노션 진행상태 진행중·대기(회신)·결과대기를 합친 숫자입니다. 보류 업무는 표시하지 않습니다.</p>
    </>
  );
}
