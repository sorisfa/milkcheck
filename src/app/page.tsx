"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Bird,
  Cat,
  Crown,
  Dog,
  Fish,
  Ghost,
  Heart,
  Rocket,
  Smile,
  Star,
  User,
} from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";

type StudentRow = {
  id: string;
  school_name: string;
  grade_class: string;
  name: string;
  is_milk_drinker: boolean;
  has_drunk: boolean;
  character_id: string;
};

const ICONS: LucideIcon[] = [
  User,
  Star,
  Heart,
  Smile,
  Crown,
  Rocket,
  Ghost,
  Cat,
  Dog,
  Bird,
  Fish,
];

function iconFor(characterId: string): LucideIcon {
  const parsed = Number.parseInt(characterId, 10);
  const n = Number.isFinite(parsed)
    ? parsed
    : [...characterId].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const idx = Math.abs(n) % ICONS.length;
  return ICONS[idx] ?? User;
}

type UiStudent = {
  id: StudentRow["id"];
  name: string;
  isMilkDrinker: boolean;
  hasDrunk: boolean;
  characterId: string;
};

function toUi(s: StudentRow): UiStudent {
  return {
    id: s.id,
    name: s.name,
    isMilkDrinker: s.is_milk_drinker,
    hasDrunk: s.has_drunk,
    characterId: s.character_id,
  };
}

function cellTone(s: UiStudent): "gray" | "lime" | "blue" {
  if (!s.isMilkDrinker) return "gray";
  if (s.hasDrunk) return "blue";
  return "lime";
}

export default function Page() {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [students, setStudents] = useState<UiStudent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatingIds, setUpdatingIds] = useState<Set<UiStudent["id"]>>(
    () => new Set(),
  );

  const fetchStudents = useCallback(async () => {
    setError(null);
    const { data, error } = await supabase
      .from("students")
      .select(
        "id, school_name, grade_class, name, is_milk_drinker, has_drunk, character_id",
      )
      .order("grade_class", { ascending: true })
      .order("name", { ascending: true })
      .limit(25);

    if (error) {
      setStudents(null);
      setError(error.message);
      return;
    }

    setStudents((data ?? []).map(toUi));
  }, [supabase]);

  useEffect(() => {
    let alive = true;

    (async () => {
      setError(null);
      const { data, error } = await supabase
        .from("students")
        .select(
          "id, school_name, grade_class, name, is_milk_drinker, has_drunk, character_id",
        )
        .order("grade_class", { ascending: true })
        .order("name", { ascending: true })
        .limit(25);

      if (!alive) return;

      if (error) {
        setStudents(null);
        setError(error.message);
        return;
      }

      setStudents((data ?? []).map(toUi));
    })().catch((e: unknown) => {
      if (!alive) return;
      setStudents(null);
      setError(e instanceof Error ? e.message : "Failed to load students");
    });

    return () => {
      alive = false;
    };
  }, [supabase]);

  const onCellClick = useCallback(
    async (s: UiStudent) => {
      const tone = cellTone(s);
      if (tone === "blue") return;

      setUpdatingIds((prev) => new Set(prev).add(s.id));
      setError(null);

      const optimistic: UiStudent =
        tone === "gray"
          ? { ...s, isMilkDrinker: true, hasDrunk: false }
          : { ...s, hasDrunk: true };

      setStudents((prev) =>
        (prev ?? []).map((x) => (x.id === s.id ? optimistic : x)),
      );

      const patch =
        tone === "gray"
          ? { is_milk_drinker: true, has_drunk: false }
          : { has_drunk: true };

      const { error } = await supabase.from("students").update(patch).eq("id", s.id);

      setUpdatingIds((prev) => {
        const next = new Set(prev);
        next.delete(s.id);
        return next;
      });

      if (error) {
        setError(error.message);
        await fetchStudents();
      }
    },
    [fetchStudents, supabase],
  );

  const cells = useMemo(() => {
    const list = students ?? [];
    const padded: Array<UiStudent | null> = [...list];
    while (padded.length < 25) padded.push(null);
    return padded.slice(0, 25);
  }, [students]);

  return (
    <div className="flex flex-1 flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <header className="px-6 py-5 sm:px-10 sm:py-8">
        <div className="mx-auto flex w-full max-w-6xl items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              우유 급식 체크
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 sm:text-base">
              연두색: 대상(미음용) · 파란색: 마셨음 · 회색: 미신청(클릭하면 신청)
            </p>
          </div>
          <button
            type="button"
            onClick={() => void fetchStudents()}
            className="shrink-0 rounded-xl bg-white px-4 py-3 text-sm font-medium text-zinc-900 shadow-sm ring-1 ring-zinc-200 hover:bg-zinc-50 active:translate-y-px dark:bg-zinc-900 dark:text-zinc-50 dark:ring-zinc-800 dark:hover:bg-zinc-800 sm:text-base"
          >
            새로고침
          </button>
        </div>
      </header>

      <main className="flex flex-1 px-6 pb-8 sm:px-10">
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4">
          {error ? (
            <div className="rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-800 ring-1 ring-red-200 dark:bg-red-950/40 dark:text-red-200 dark:ring-red-900 sm:text-base">
              {error}
            </div>
          ) : null}

          {students === null ? (
            <div className="flex flex-1 items-center justify-center">
              <div className="rounded-2xl bg-white px-6 py-5 text-base text-zinc-700 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-800">
                불러오는 중…
              </div>
            </div>
          ) : (
            <div className="grid flex-1 grid-cols-5 gap-4 sm:gap-5">
              {cells.map((s, idx) => {
                if (!s) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="aspect-square rounded-3xl bg-white/60 ring-1 ring-zinc-200 dark:bg-zinc-900/40 dark:ring-zinc-800"
                    />
                  );
                }

                const tone = cellTone(s);
                const Icon = iconFor(s.characterId);
                const isUpdating = updatingIds.has(s.id);

                const base =
                  "group relative flex aspect-square select-none flex-col items-center justify-center gap-3 rounded-3xl px-3 text-center shadow-sm ring-1 transition active:translate-y-px focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-50 dark:focus-visible:ring-offset-zinc-950";

                const toneClass =
                  tone === "gray"
                    ? "bg-zinc-200 text-zinc-700 ring-zinc-300 hover:bg-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-700 dark:hover:bg-zinc-700"
                    : tone === "blue"
                      ? "bg-sky-500 text-white ring-sky-400 hover:bg-sky-600 dark:bg-sky-500 dark:ring-sky-400 dark:hover:bg-sky-600"
                      : "bg-lime-300 text-zinc-900 ring-lime-300 hover:bg-lime-400 dark:bg-lime-300 dark:ring-lime-300 dark:hover:bg-lime-400";

                return (
                  <button
                    key={String(s.id)}
                    type="button"
                    disabled={isUpdating}
                    onClick={() => void onCellClick(s)}
                    className={[
                      base,
                      toneClass,
                      isUpdating ? "opacity-70" : "",
                    ].join(" ")}
                    aria-label={`${s.name} ${
                      tone === "gray"
                        ? "우유 미신청"
                        : tone === "blue"
                          ? "마셨음"
                          : "대상(미음용)"
                    }`}
                  >
                    <Icon className="h-10 w-10 opacity-90 sm:h-12 sm:w-12" />
                    <div className="text-lg font-semibold leading-tight sm:text-xl">
                      {s.name}
                    </div>
                    {isUpdating ? (
                      <div className="absolute right-3 top-3 h-2.5 w-2.5 animate-pulse rounded-full bg-white/80 dark:bg-white/70" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

