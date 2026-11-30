"use client";

import { useState } from "react";
import { outlineButton } from "@/components/Button";
import Checkbox from "@/components/Checkbox";
import { SelectDropdown } from "@/components/Dropdown";
import ExternalLink from "@/components/ExternalLink";
import MemberDropdown from "@/components/MemberDropdown";
import PageHeader from "@/components/PageHeader";
import { Unavailable } from "@/components/work/ui";
import type { Task } from "@/lib/data/types";
import { NOTION_TASKS_URL } from "@/lib/links";
import { byDue, isDone, isOverdue, matchesAssignees, recentlyDone } from "@/lib/tasks";
import { useUser } from "@/lib/user";
import { BOARD_STATUSES, toBoardTasks, valuesOf } from "@/lib/work/board";
import { useWorkFeed } from "@/lib/work/feed";
import TaskCard from "./TaskCard";
import TaskDetail from "./TaskDetail";

const COLUMN_NOTE: Record<(typeof BOARD_STATUSES)[number], string> = {
  준비: "시작 전",
  지연: "일정이 밀린 업무",
  진행중: "진행 중인 업무",
  "대기(회신)": "회신을 기다리는 중",
  결과대기: "결과를 기다리는 중",
  완료: "최근 2주",
};
const ALL = "all";
// Columns fold like toggles; 완료 always starts folded.
const FOLD_DEFAULT: Record<string, boolean> = { 완료: true };

const withAll = (values: readonly string[]) => [{ value: ALL, label: "전체" }, ...values.map((value) => ({ value, label: value }))];

export default function ProgressView() {
  const { members } = useUser();
  const { feed } = useWorkFeed();

  return (
    <>
      <PageHeader
        title="진행 현황"
        description="노션 업무 표의 진행 상태를 담당자, 마감일 기준으로 확인합니다."
        actions={
          <ExternalLink href={NOTION_TASKS_URL} className={outlineButton}>
            노션에서 업무 추가
          </ExternalLink>
        }
      />
      {!feed ? (
        <p className="py-20 text-center text-muted">노션을 불러오는 중</p>
      ) : !feed.notion ? (
        <Unavailable source="노션" reason={feed.errors?.notion} />
      ) : (
        <Board tasks={toBoardTasks(feed.notion.tasks, members)} />
      )}
    </>
  );
}

function Board({ tasks }: { tasks: Task[] }) {
  const { members } = useUser();
  const [query, setQuery] = useState("");
  const [memberIds, setMemberIds] = useState(() => members.map((member) => member.id));
  const [category, setCategory] = useState(ALL);
  const [projectId, setProjectId] = useState(ALL);
  const [kind, setKind] = useState(ALL);
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [importantOnly, setImportantOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [folded, setFolded] = useState(FOLD_DEFAULT);
  const toggleFold = (status: string) => setFolded((prev) => ({ ...prev, [status]: !prev[status] }));

  const projects = tasks.filter((task) => tasks.some((t) => t.parentId === task.id)).sort((a, b) => a.title.localeCompare(b.title, "ko"));
  const everyone = memberIds.length === members.length;
  const keyword = query.trim().toLowerCase();
  const visible = tasks
    .filter(
      (task) =>
        task.title.toLowerCase().includes(keyword) &&
        matchesAssignees(task.assigneeIds, memberIds, everyone) &&
        (category === ALL || task.category === category) &&
        (projectId === ALL || task.id === projectId || task.parentId === projectId) &&
        (kind === ALL || task.kind === kind) &&
        (!overdueOnly || isOverdue(task)) &&
        (!importantOnly || task.important) &&
        (!isDone(task) || recentlyDone(task, 14)),
    )
    .sort(byDue);
  const selected = tasks.find((task) => task.id === selectedId);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="업무명 검색"
          className="h-[38px] w-52 rounded-lg border border-line bg-white px-3 outline-none focus:border-ink"
        />
        <MemberDropdown value={memberIds} onChange={setMemberIds} />
        <SelectDropdown label="카테고리" value={category} options={withAll(valuesOf(tasks, "category"))} onChange={setCategory} />
        <SelectDropdown
          label="프로젝트"
          value={projectId}
          options={[{ value: ALL, label: "전체" }, ...projects.map((p) => ({ value: p.id, label: p.title }))]}
          onChange={setProjectId}
        />
        <SelectDropdown label="구분" value={kind} options={withAll(valuesOf(tasks, "kind"))} onChange={setKind} />
        <Checkbox label="마감 지난 업무만" showLabel checked={overdueOnly} onChange={() => setOverdueOnly((v) => !v)} />
        <Checkbox label="중요 업무만" showLabel checked={importantOnly} onChange={() => setImportantOnly((v) => !v)} />
      </div>

      {/* Six status columns scroll sideways; the detail panel stays on the right. */}
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1 overflow-x-auto pb-2">
          <div className="grid grid-cols-[repeat(6,minmax(200px,1fr))] items-start gap-3">
            {BOARD_STATUSES.map((status) => {
              const column = visible.filter((task) => task.status === status);
              const open = !folded[status];
              return (
                <section key={status} data-column={status} className="rounded-xl bg-soft p-3">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => toggleFold(status)}
                    className={`flex w-full items-start gap-2 rounded-lg px-1 text-left hover:bg-line/40 ${open ? "mb-3" : ""}`}
                  >
                    <span className={`mt-0.5 text-sm text-muted transition-transform ${open ? "rotate-90" : ""}`} aria-hidden>
                      ▶
                    </span>
                    <span>
                      <span className={`block text-base font-bold ${status === "지연" && column.length ? "text-danger" : ""}`}>
                        {status} <span className="font-normal text-muted">{column.length}</span>
                      </span>
                      <span className="block text-sm text-muted">{open ? COLUMN_NOTE[status] : "눌러서 펼치기"}</span>
                    </span>
                  </button>
                  {open && (
                    <>
                      <ul className="space-y-2.5">
                        {column.map((task) => (
                          <li key={task.id}>
                            <TaskCard task={task} tasks={tasks} selected={task.id === selectedId} onSelect={() => setSelectedId(task.id)} />
                          </li>
                        ))}
                      </ul>
                      {column.length === 0 && <p className="px-1 py-4 text-sm text-muted">해당 업무 없음</p>}
                    </>
                  )}
                </section>
              );
            })}
          </div>
        </div>
        <div className="sticky top-4 w-[340px] shrink-0">
          <TaskDetail task={selected} tasks={tasks} />
        </div>
      </div>

      <p className="mt-5 rounded-xl bg-soft px-5 py-3 text-muted">
        이 화면은 확인용입니다. 업무 추가와 수정은 노션에서 하고, 바꾼 내용은 몇 분 안에 반영됩니다. 바로 확인하려면 상단 새로고침을
        누르세요. 보류 업무는 표시하지 않습니다.
      </p>
    </>
  );
}
