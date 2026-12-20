"use client";

type Period = "year" | "quarter" | "month" | "week";

export function PeriodFilter({ periods, selected }: { periods: readonly Period[]; selected: Period | "all" }) {
  return (
    <form className="period-filter" action="/app/goals" method="get">
      <label htmlFor="period-filter">Show period</label>
      <select id="period-filter" name="period" value={selected} onChange={(event) => event.currentTarget.form?.requestSubmit()}>
        <option value="all">All periods</option>
        {periods.map((period) => <option key={period} value={period}>{period[0]?.toUpperCase()}{period.slice(1)}</option>)}
      </select>
      <button className="period-filter-fallback" type="submit">Apply filter</button>
    </form>
  );
}
