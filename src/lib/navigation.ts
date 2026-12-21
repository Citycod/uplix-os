export const sections = {
  today: { title: "Today", description: "Your daily focus will live here.", milestone: "M3" },
  goals: { title: "Goals", description: "Your goals and progress will live here.", milestone: "M2" },
  add: { title: "Add", description: "Quick actions will live here.", milestone: "M3" },
  review: { title: "Review", description: "Reflect on the week and choose your next priorities.", milestone: "M5" },
  more: { title: "More", description: "Your tools and settings will live here.", milestone: "Later" },
  dashboard: { title: "Dashboard", description: "See your four areas in context.", milestone: "M5" },
  planner: { title: "Planner", description: "Your week and month plans will live here.", milestone: "M3" },
  habits: { title: "Habits", description: "Build the small promises that add up.", milestone: "M4" },
  wins: { title: "Wins", description: "Keep evidence of what you moved forward.", milestone: "M4" },
  people: { title: "People", description: "Remember who matters and keep in touch.", milestone: "M6" },
  finance: { title: "Finance", description: "Track money in, money out, and the savings you are building.", milestone: "M7" },
  books: { title: "Books", description: "Track what you read and keep the lessons.", milestone: "M8" },
  settings: { title: "Settings", description: "Your preferences will live here.", milestone: "M1" },
} as const;

export type Section = keyof typeof sections;

export const primaryNav: Section[] = ["today", "goals", "add", "review", "more"];
export const secondaryNav: Section[] = ["dashboard", "planner", "habits", "wins", "people", "finance", "books", "settings"];
