import { addCalendarDays, dateInTimezone, weekStart } from "@/features/planning/date-logic";
import { getCurrentWorkspace } from "@/features/identity/queries";
import { getFinanceWeeklyStats } from "@/features/finance/queries";
import { getDashboardReadingData } from "@/features/books/queries";
import { z } from "zod";
import type { ReviewStats } from "./schemas";

type SnapshotRow = ReviewStats;

const reviewStatsSchema = z.object({
  workspace_id: z.uuid().optional(), life_area_id: z.uuid(),
  tasks_completed: z.number(), tasks_open_overdue: z.number(), habit_done: z.number(), habit_target: z.number(),
  goals_moved: z.number(), goals_neglected: z.number(), wins_count: z.number(),
  people_contacted_in_rhythm: z.number().default(0), people_overdue: z.number().default(0),
  pages_read: z.number().default(0), books_finished: z.number().default(0),
});

const dashboardSnapshotSchema = z.object({
  today: z.iso.date(), week_start: z.iso.date(), review_week: z.iso.date(), review_needed: z.boolean(),
  areas: z.array(z.object({ id: z.uuid(), name: z.string(), color: z.string(), sort_order: z.number(), effort: z.number(), balance_percent: z.number() })),
  habits: z.array(z.object({ id: z.uuid(), name: z.string(), life_area_id: z.uuid(), is_private: z.boolean(), current_streak: z.number(), longest_streak: z.number(), week_done: z.number(), week_target: z.number() })),
  goals: z.array(z.object({ id: z.uuid(), title: z.string(), life_area_id: z.uuid(), period_type: z.string(), due_date: z.iso.date(), progress_percent: z.number(), item_count: z.number(), area_name: z.string(), area_color: z.string() })),
  neglected_goals: z.array(z.object({ id: z.uuid(), title: z.string(), life_area_id: z.uuid(), period_type: z.string(), due_date: z.iso.date(), area_name: z.string(), area_color: z.string() })),
  wins: z.array(z.object({ id: z.uuid(), title: z.string(), life_area_id: z.uuid().nullable(), achieved_on: z.iso.date(), area_name: z.string().nullable(), area_color: z.string().nullable() })),
});

function asSnapshot(value: unknown): SnapshotRow[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): SnapshotRow[] => {
    const parsed = reviewStatsSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

export async function getReviewPageData(selectedWeek?: string) {
  const { client, workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(new Date(), workspace.timezone);
  const currentWeek = weekStart(today);
  const selectedIsMonday = selectedWeek && /^\d{4}-\d{2}-\d{2}$/.test(selectedWeek)
    && new Date(`${selectedWeek}T00:00:00.000Z`).getUTCDay() === 1 && selectedWeek <= currentWeek;
  const week = selectedIsMonday ? selectedWeek : addCalendarDays(currentWeek, -7);
  const from = addCalendarDays(weekStart(today), -35);
  const finance = getFinanceWeeklyStats(week,addCalendarDays(week,7));
  const [{ data: areas, error: areasError }, { data: stats, error: statsError }, { data: review, error: reviewError }, { data: reviews, error: reviewsError }, {data:reading,error:readingError}] = await Promise.all([
    client.from("life_areas").select("id,key,name,color,is_private,sort_order").eq("workspace_id", workspace.id).order("sort_order"),
    client.rpc("weekly_stats", { p_week_start: week }),
    client.from("weekly_reviews").select("id,week_start,stats_snapshot,went_well,avoided,change_next,completed_at").eq("workspace_id", workspace.id).eq("week_start", week).maybeSingle(),
    client.from("weekly_reviews").select("id,week_start,stats_snapshot,completed_at").eq("workspace_id", workspace.id).gte("week_start", from).order("week_start", { ascending: false }),
    client.rpc("weekly_book_reflections",{p_week_start:week}),
  ]);
  if (areasError || statsError || reviewError || reviewsError || readingError) throw new Error("Weekly review data could not be loaded.");
  const { data: priorities, error: prioritiesError } = review
    ? await client.from("weekly_review_priorities").select("id,life_area_id,title,sort_order,due_date,task_id").eq("workspace_id", workspace.id).eq("review_id", review.id).order("life_area_id").order("sort_order")
    : { data: [], error: null };
  if (prioritiesError) throw new Error("Review priorities could not be loaded.");
  const shownStats: ReviewStats[] = review ? asSnapshot(review.stats_snapshot) : stats ?? [];
  const statsByArea = new Map(shownStats.map((row) => [row.life_area_id, row]));
  const financeStats = await finance;
  return {
    today, currentWeek, week, areas: areas ?? [], stats: (areas ?? []).map((area) => statsByArea.get(area.id) ?? {
      workspace_id: workspace.id, life_area_id: area.id, tasks_completed: 0, tasks_open_overdue: 0,
      habit_done: 0, habit_target: 0, goals_moved: 0, goals_neglected: 0, wins_count: 0,
      people_contacted_in_rhythm: 0, people_overdue: 0,
      pages_read: 0, books_finished: 0,
    }),
    review: review ? { ...review, stats_snapshot: asSnapshot(review.stats_snapshot) } : null,
    priorities: priorities ?? [],
    pastReviews: (reviews ?? []).map((item) => ({ ...item, stats_snapshot: asSnapshot(item.stats_snapshot) })),
    readingReflections:(reading ?? []).map((item) => ({...item,area:(areas ?? []).find((area) => area.id === item.life_area_id) ?? null})),
    finance:financeStats,
  };
}

export async function getDashboardData() {
  const { client, workspace } = await getCurrentWorkspace();
  const { data, error } = await client.rpc("dashboard_overview");
  if (error) throw new Error("Dashboard data could not be loaded.");
  const snapshot = dashboardSnapshotSchema.safeParse(data);
  if (!snapshot.success) throw new Error("Dashboard data had an unexpected shape.");
  const result = snapshot.data;
  const [{ data: weeklyStats, error: weeklyStatsError }, { data: socialArea, error: socialAreaError },
    {data:monthlyRows,error:monthlySummaryError},{data:savingsGoals,error:savingsGoalsError},reading] = await Promise.all([
    client.rpc("weekly_stats", { p_week_start: result.week_start }),
    client.from("life_areas").select("id").eq("workspace_id", workspace.id).eq("key", "social").maybeSingle(),
    client.rpc("monthly_summary",{}),
    client.from("savings_goals_progress").select("id,name,target_minor,currency_code,linked_account_id,balance_minor").eq("workspace_id",workspace.id).order("created_at",{ascending:false}).limit(1),
    getDashboardReadingData(),
  ]);
  if (weeklyStatsError || socialAreaError || monthlySummaryError || savingsGoalsError) throw new Error("Dashboard stats could not be loaded.");
  const socialStats = weeklyStats?.find((row) => row.life_area_id === socialArea?.id);
  const savingsGoalRow = savingsGoals?.[0];
  const savingsGoal = savingsGoalRow?.id && savingsGoalRow.name && savingsGoalRow.target_minor !== null
    && savingsGoalRow.currency_code
    ? {...savingsGoalRow,id:savingsGoalRow.id,name:savingsGoalRow.name,
        target_minor:savingsGoalRow.target_minor,currency_code:savingsGoalRow.currency_code}
    : null;
  const monthlySummary = monthlyRows?.find((row) => row.workspace_id === workspace.id);
  const linkedBalance = savingsGoal?.balance_minor ?? "0";
  const savingTarget = savingsGoal ? BigInt(String(savingsGoal.target_minor)) : BigInt("0");
  const savingBalance = BigInt(String(linkedBalance));
  const areaById = new Map(result.areas.map((area) => [area.id, { id: area.id, name: area.name, color: area.color }]));
  const habits = result.habits.map((habit) => ({ ...habit,
    streak: { current_streak: habit.current_streak, longest_streak: habit.longest_streak, week_done: habit.week_done, week_target: habit.week_target },
    area: areaById.get(habit.life_area_id) ?? null,
  }));
  const habitsDone = habits.reduce((sum, habit) => sum + habit.streak.week_done, 0);
  const habitsTarget = habits.reduce((sum, habit) => sum + habit.streak.week_target, 0);
  const allGoals = result.goals.map((goal) => ({ ...goal, progress: goal.progress_percent, area: { id: goal.life_area_id, name: goal.area_name, color: goal.area_color } }));
  return {
    today: result.today, week: result.week_start, reviewWeek: result.review_week, reviewNeeded: result.review_needed,
    areas: result.areas.map((area) => ({ ...area, balance: area.balance_percent })),
    neglectedGoals: result.neglected_goals.map((goal) => ({ ...goal, area: { id: goal.life_area_id, name: goal.area_name, color: goal.area_color } })),
    habits, habitRate: habitsTarget > 0 ? Math.round((habitsDone / habitsTarget) * 100) : null,
    peopleContactedInRhythm: socialStats?.people_contacted_in_rhythm ?? 0,
    peopleOverdue: socialStats?.people_overdue ?? 0,
    reading,
    money:{
      currencyCode:workspace.default_currency,
      incomeMinor:String(monthlySummary?.income_minor ?? "0"),
      expenseMinor:String(monthlySummary?.expense_minor ?? "0"),
      savingsGoal:savingsGoal ? {
        name:savingsGoal.name,currencyCode:savingsGoal.currency_code,balanceMinor:String(linkedBalance),targetMinor:String(savingsGoal.target_minor),
        progressPercent:savingTarget > BigInt("0")
          ? Number(((savingBalance > savingTarget ? savingTarget : savingBalance) < BigInt("0")
            ? BigInt("0") : (savingBalance > savingTarget ? savingTarget : savingBalance))*BigInt("100")/savingTarget)
          : 0,
      } : null,
    },
    goals: allGoals.slice(0, 5),
    wins: result.wins.map((win) => ({ ...win, area: win.life_area_id && win.area_name && win.area_color ? { id: win.life_area_id, name: win.area_name, color: win.area_color } : null })),
  };
}

export async function getWeeklyReviewPrompt() {
  const { client, workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(new Date(), workspace.timezone);
  const weekday = new Date(`${today}T00:00:00.000Z`).getUTCDay();
  if (weekday !== 0 && weekday !== 1) return null;
  const lastWeek = addCalendarDays(weekStart(today), -7);
  const { data, error } = await client.from("weekly_reviews").select("id").eq("workspace_id", workspace.id).eq("week_start", lastWeek).maybeSingle();
  if (error) throw new Error("Weekly review reminder could not be loaded.");
  return data ? null : { week: lastWeek };
}
