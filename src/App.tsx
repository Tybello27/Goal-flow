import { AnimatePresence, motion } from 'framer-motion';
import { FormEvent, useEffect, useMemo, useState } from 'react';

type Category = 'Fitness' | 'Career' | 'Education' | 'Finance' | 'Health' | 'Personal Development';
type Priority = 'Low' | 'Medium' | 'High';
type View = 'dashboard' | 'goals' | 'habits' | 'timeline' | 'analytics' | 'achievements' | 'profile';
type ThemeMode = 'light' | 'dark';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

type Milestone = {
  id: string;
  title: string;
  completed: boolean;
  dueDate?: string;
};

type GoalTask = {
  id: string;
  title: string;
  completed: boolean;
  recurring: boolean;
};

type HistoryEvent = {
  id: string;
  date: string;
  type: 'created' | 'updated' | 'milestone' | 'task' | 'completed' | 'archived';
  text: string;
};

type Goal = {
  id: string;
  title: string;
  category: Category;
  icon: string;
  priority: Priority;
  deadline: string;
  progress: number;
  archived: boolean;
  recurring: 'None' | 'Daily' | 'Weekly' | 'Monthly';
  notes: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  milestones: Milestone[];
  tasks: GoalTask[];
  history: HistoryEvent[];
};

type Habit = {
  id: string;
  title: string;
  icon: string;
  goalId: string;
  streak: number;
  completedDates: string[];
};

type Settings = {
  theme: ThemeMode;
  notifications: boolean;
  onboarded: boolean;
  accent: 'blue' | 'emerald' | 'amber';
};

type GoalFlowData = {
  version: 1;
  goals: Goal[];
  habits: Habit[];
  settings: Settings;
  points: number;
};

const DATA_KEY = 'goalflow.data.v1';
const USER_NAME = 'Tomisin';

const categories: { name: Category; icon: string; gradient: string }[] = [
  { name: 'Fitness', icon: '🏃🏽', gradient: 'from-sky-500 to-teal-400' },
  { name: 'Career', icon: '💼', gradient: 'from-blue-600 to-indigo-500' },
  { name: 'Education', icon: '📚', gradient: 'from-emerald-500 to-cyan-500' },
  { name: 'Finance', icon: '💰', gradient: 'from-amber-400 to-orange-500' },
  { name: 'Health', icon: '🧘🏽', gradient: 'from-teal-400 to-emerald-500' },
  { name: 'Personal Development', icon: '🌱', gradient: 'from-violet-500 to-sky-500' },
];

const quotes = [
  'Flow with the future, not the past.',
  'Small daily wins become extraordinary transformations.',
  'Focus turns intention into momentum.',
  'Your future self is built by today’s tiny promise kept.',
];

const navItems: { id: View; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Home', icon: '⌂' },
  { id: 'goals', label: 'Goals', icon: '◎' },
  { id: 'habits', label: 'Habits', icon: '☑' },
  { id: 'analytics', label: 'Analytics', icon: '▥' },
  { id: 'profile', label: 'Profile', icon: '♙' },
];

const uid = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `gf_${Date.now()}_${Math.random().toString(36).slice(2)}`;
};

const todayIso = () => new Date().toISOString().slice(0, 10);
const displayDate = (value: string) => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(`${value}T12:00:00`));
const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, Math.round(value)));
const daysUntil = (date: string) => Math.ceil((new Date(`${date}T12:00:00`).getTime() - new Date(`${todayIso()}T12:00:00`).getTime()) / 86400000);

function history(type: HistoryEvent['type'], text: string): HistoryEvent {
  return { id: uid(), type, text, date: new Date().toISOString() };
}

function createGoal(input: Partial<Goal> & Pick<Goal, 'title' | 'category' | 'priority' | 'deadline'>): Goal {
  const category = categories.find((item) => item.name === input.category) ?? categories[0];
  const now = new Date().toISOString();
  return {
    id: input.id ?? uid(),
    title: input.title,
    category: input.category,
    icon: input.icon ?? category.icon,
    priority: input.priority,
    deadline: input.deadline,
    progress: clamp(input.progress ?? 0),
    archived: input.archived ?? false,
    recurring: input.recurring ?? 'Weekly',
    notes: input.notes ?? '',
    createdAt: input.createdAt ?? now,
    updatedAt: now,
    completedAt: input.completedAt,
    milestones: input.milestones ?? [],
    tasks: input.tasks ?? [],
    history: input.history ?? [history('created', `Created ${input.title}`)],
  };
}

function seedData(): GoalFlowData {
  const goals = [
    createGoal({
      title: 'Run Marathon',
      category: 'Fitness',
      priority: 'High',
      deadline: '2026-08-22',
      progress: 70,
      recurring: 'Daily',
      notes: 'Build endurance and complete a confident city marathon finish.',
      milestones: [
        { id: uid(), title: '5K completed', completed: true, dueDate: '2026-07-12' },
        { id: uid(), title: '10K completed', completed: true, dueDate: '2026-07-26' },
        { id: uid(), title: '28K long run', completed: false, dueDate: '2026-08-12' },
      ],
      tasks: [
        { id: uid(), title: 'Morning run', completed: true, recurring: true },
        { id: uid(), title: 'Stretch for 10 minutes', completed: false, recurring: true },
      ],
      history: [history('created', 'Created Run Marathon'), history('milestone', 'Finished 10K milestone')],
    }),
    createGoal({
      title: 'AI Course Goal',
      category: 'Education',
      priority: 'Medium',
      deadline: '2026-09-05',
      progress: 45,
      recurring: 'Weekly',
      notes: 'Complete lessons, capstone project, and portfolio case study.',
      milestones: [
        { id: uid(), title: 'Complete fundamentals', completed: true, dueDate: '2026-07-18' },
        { id: uid(), title: 'Ship mini model demo', completed: false, dueDate: '2026-08-10' },
        { id: uid(), title: 'Publish capstone', completed: false, dueDate: '2026-09-02' },
      ],
      tasks: [
        { id: uid(), title: 'Read one module', completed: false, recurring: true },
        { id: uid(), title: 'Practice notebook', completed: false, recurring: true },
      ],
    }),
    createGoal({
      title: 'New Promotion Goal',
      category: 'Career',
      priority: 'High',
      deadline: '2026-10-01',
      progress: 28,
      recurring: 'Weekly',
      notes: 'Create visibility, own high-impact work, and document wins.',
      milestones: [
        { id: uid(), title: 'Portfolio of achievements', completed: false, dueDate: '2026-08-30' },
        { id: uid(), title: 'Mentor feedback session', completed: false, dueDate: '2026-09-14' },
      ],
      tasks: [
        { id: uid(), title: 'Write weekly wins', completed: false, recurring: true },
      ],
    }),
    createGoal({
      title: 'Emergency Fund',
      category: 'Finance',
      priority: 'Medium',
      deadline: '2026-11-15',
      progress: 62,
      recurring: 'Monthly',
      notes: 'Save 6 months of expenses with automated deposits.',
      milestones: [
        { id: uid(), title: 'Save first ₦500k', completed: true, dueDate: '2026-07-25' },
        { id: uid(), title: 'Automate monthly transfer', completed: false, dueDate: '2026-08-05' },
      ],
      tasks: [
        { id: uid(), title: 'Review budget', completed: false, recurring: true },
      ],
    }),
  ];

  return {
    version: 1,
    goals,
    habits: [
      { id: uid(), title: 'Read', icon: '📖', goalId: goals[1].id, streak: 12, completedDates: [todayIso()] },
      { id: uid(), title: 'Meditate', icon: '🧘🏽', goalId: goals[3].id, streak: 7, completedDates: [] },
      { id: uid(), title: 'Goal Work', icon: '📝', goalId: goals[2].id, streak: 4, completedDates: [] },
      { id: uid(), title: 'Habit streak', icon: '🗓️', goalId: goals[0].id, streak: 30, completedDates: [todayIso()] },
    ],
    settings: { theme: 'light', notifications: false, onboarded: false, accent: 'blue' },
    points: 840,
  };
}

function loadData(): GoalFlowData {
  if (typeof window === 'undefined') return seedData();
  try {
    const raw = window.localStorage.getItem(DATA_KEY);
    if (!raw) return seedData();
    const parsed = JSON.parse(raw) as GoalFlowData;
    if (parsed.version !== 1 || !Array.isArray(parsed.goals)) return seedData();
    return parsed;
  } catch {
    return seedData();
  }
}

function priorityStyle(priority: Priority) {
  if (priority === 'High') return 'bg-rose-500/15 text-rose-600 dark:text-rose-300';
  if (priority === 'Medium') return 'bg-amber-400/20 text-amber-700 dark:text-amber-200';
  return 'bg-emerald-400/15 text-emerald-700 dark:text-emerald-200';
}

function categoryGradient(category: Category) {
  return categories.find((item) => item.name === category)?.gradient ?? 'from-sky-500 to-emerald-500';
}

function recalcGoalProgress(goal: Goal) {
  const total = goal.milestones.length + goal.tasks.length;
  if (!total) return goal.progress;
  const done = goal.milestones.filter((m) => m.completed).length + goal.tasks.filter((t) => t.completed).length;
  return clamp((done / total) * 100);
}

function App() {
  const [data, setData] = useState<GoalFlowData>(() => loadData());
  const [view, setView] = useState<View>('dashboard');
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosBanner, setIosBanner] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<Category | 'All'>('All');
  const [historyFilter, setHistoryFilter] = useState<HistoryEvent['type'] | 'all'>('all');

  useEffect(() => {
    window.localStorage.setItem(DATA_KEY, JSON.stringify(data));
    document.documentElement.classList.toggle('dark', data.settings.theme === 'dark');
    document.documentElement.style.colorScheme = data.settings.theme;
  }, [data]);

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);

    const standalone = window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    const isiOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIosBanner(isiOS && !standalone);

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const activeGoals = useMemo(() => data.goals.filter((goal) => !goal.archived && goal.progress < 100), [data.goals]);
  const completedGoals = useMemo(() => data.goals.filter((goal) => goal.progress >= 100), [data.goals]);
  const visibleGoals = useMemo(() => {
    return data.goals.filter((goal) => {
      const matchCategory = categoryFilter === 'All' || goal.category === categoryFilter;
      const matchSearch = `${goal.title} ${goal.category} ${goal.notes}`.toLowerCase().includes(search.toLowerCase());
      return matchCategory && matchSearch && !goal.archived;
    });
  }, [data.goals, categoryFilter, search]);
  const overallProgress = data.goals.length ? clamp(data.goals.reduce((sum, goal) => sum + goal.progress, 0) / data.goals.length) : 0;
  const currentStreak = data.habits.length ? Math.max(...data.habits.map((habit) => habit.streak)) : 0;
  const todaysTasks = data.goals.flatMap((goal) => goal.tasks.map((task) => ({ ...task, goalId: goal.id, goalTitle: goal.title, category: goal.category })));
  const upcoming = [...data.goals]
    .filter((goal) => !goal.archived && daysUntil(goal.deadline) >= -1)
    .sort((a, b) => daysUntil(a.deadline) - daysUntil(b.deadline))
    .slice(0, 5);
  const historyEvents = data.goals
    .flatMap((goal) => goal.history.map((event) => ({ ...event, goalTitle: goal.title })))
    .filter((event) => historyFilter === 'all' || event.type === historyFilter)
    .filter((event) => `${event.text} ${event.goalTitle}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return `Good Morning, ${USER_NAME} ☀️`;
    if (hour < 18) return `Hi, ${USER_NAME} 👋`;
    return `Welcome back, ${USER_NAME} 🚀`;
  }, []);

  function updateGoal(nextGoal: Goal, celebrateIfCompleted = true) {
    const wasComplete = data.goals.find((goal) => goal.id === nextGoal.id)?.progress === 100;
    const completedNow = nextGoal.progress === 100 && !wasComplete;
    const finalGoal = {
      ...nextGoal,
      updatedAt: new Date().toISOString(),
      completedAt: completedNow ? new Date().toISOString() : nextGoal.completedAt,
      history: completedNow ? [history('completed', `${nextGoal.title} completed!`), ...nextGoal.history] : nextGoal.history,
    };
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) => (goal.id === finalGoal.id ? finalGoal : goal)),
      points: prev.points + (completedNow ? 150 : 0),
    }));
    setSelectedGoal((current) => (current?.id === finalGoal.id ? finalGoal : current));
    if (completedNow && celebrateIfCompleted) {
      setCelebrate(true);
      window.setTimeout(() => setCelebrate(false), 2200);
    }
  }

  function saveGoal(goal: Goal) {
    if (data.goals.some((item) => item.id === goal.id)) {
      updateGoal({ ...goal, history: [history('updated', `Updated ${goal.title}`), ...goal.history] }, false);
    } else {
      setData((prev) => ({ ...prev, goals: [goal, ...prev.goals], points: prev.points + 25 }));
    }
    setShowGoalForm(false);
    setEditingGoal(null);
  }

  function archiveGoal(goalId: string) {
    const goal = data.goals.find((item) => item.id === goalId);
    if (!goal) return;
    updateGoal({ ...goal, archived: true, history: [history('archived', `Archived ${goal.title}`), ...goal.history] }, false);
    setSelectedGoal(null);
  }

  function deleteGoal(goalId: string) {
    setData((prev) => ({ ...prev, goals: prev.goals.filter((goal) => goal.id !== goalId), habits: prev.habits.filter((habit) => habit.goalId !== goalId) }));
    setSelectedGoal(null);
  }

  function toggleTask(goalId: string, taskId: string) {
    const goal = data.goals.find((item) => item.id === goalId);
    if (!goal) return;
    const tasks = goal.tasks.map((task) => (task.id === taskId ? { ...task, completed: !task.completed } : task));
    const text = tasks.find((task) => task.id === taskId)?.completed ? 'Task completed' : 'Task reopened';
    const next = { ...goal, tasks, history: [history('task', `${text} in ${goal.title}`), ...goal.history] };
    updateGoal({ ...next, progress: recalcGoalProgress(next) });
  }

  function toggleMilestone(goalId: string, milestoneId: string) {
    const goal = data.goals.find((item) => item.id === goalId);
    if (!goal) return;
    const milestones = goal.milestones.map((milestone) => (milestone.id === milestoneId ? { ...milestone, completed: !milestone.completed } : milestone));
    const text = milestones.find((milestone) => milestone.id === milestoneId)?.completed ? 'Milestone completed' : 'Milestone reopened';
    const next = { ...goal, milestones, history: [history('milestone', `${text}: ${goal.title}`), ...goal.history] };
    updateGoal({ ...next, progress: recalcGoalProgress(next) });
  }

  function toggleHabit(habitId: string) {
    setData((prev) => {
      const today = todayIso();
      return {
        ...prev,
        points: prev.points + 10,
        habits: prev.habits.map((habit) => {
          if (habit.id !== habitId) return habit;
          const done = habit.completedDates.includes(today);
          return {
            ...habit,
            streak: Math.max(0, habit.streak + (done ? -1 : 1)),
            completedDates: done ? habit.completedDates.filter((date) => date !== today) : [...habit.completedDates, today],
          };
        }),
      };
    });
  }

  async function installApp() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  async function enableNotifications() {
    if (!('Notification' in window)) return;
    const permission = await Notification.requestPermission();
    const enabled = permission === 'granted';
    setData((prev) => ({ ...prev, settings: { ...prev.settings, notifications: enabled } }));
    if (enabled) new Notification('GoalFlow reminders enabled', { body: 'We’ll help you protect your daily flow.' });
  }

  if (!data.settings.onboarded) {
    return <Onboarding onFinish={() => setData((prev) => ({ ...prev, settings: { ...prev.settings, onboarded: true } }))} />;
  }

  return (
    <div className="min-h-screen overflow-hidden bg-[#eef7ff] text-slate-950 transition-colors duration-500 dark:bg-[#07171b] dark:text-white">
      <div className="pointer-events-none fixed inset-0 opacity-90">
        <div className="absolute -left-28 top-0 h-80 w-80 rounded-full bg-sky-300/40 blur-3xl dark:bg-teal-500/20" />
        <div className="absolute right-0 top-24 h-96 w-96 rounded-full bg-emerald-300/40 blur-3xl dark:bg-sky-600/20" />
        <div className="absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-amber-200/50 blur-3xl dark:bg-amber-500/10" />
      </div>

      {celebrate && <Confetti />}
      {iosBanner && <IOSBanner onClose={() => setIosBanner(false)} />}

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl gap-6 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-8">
        <aside className="sticky top-6 hidden h-[calc(100vh-3rem)] w-24 shrink-0 flex-col items-center rounded-[2rem] border border-white/50 bg-white/55 p-3 shadow-2xl shadow-sky-900/10 backdrop-blur-2xl dark:border-white/10 dark:bg-white/8 lg:flex">
          <Logo compact />
          <div className="mt-8 flex flex-1 flex-col gap-3">
            {navItems.map((item) => (
              <NavButton key={item.id} item={item} active={view === item.id} onClick={() => setView(item.id)} />
            ))}
            <NavButton item={{ id: 'timeline', label: 'Timeline', icon: '◷' }} active={view === 'timeline'} onClick={() => setView('timeline')} />
            <NavButton item={{ id: 'achievements', label: 'Badges', icon: '✦' }} active={view === 'achievements'} onClick={() => setView('achievements')} />
          </div>
          <button
            onClick={() => {
              setEditingGoal(null);
              setShowGoalForm(true);
            }}
            className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-500 text-3xl text-white shadow-xl shadow-teal-600/25 transition hover:scale-105"
            aria-label="Quick add goal"
          >
            +
          </button>
        </aside>

        <main className="w-full min-w-0">
          <TopBar
            theme={data.settings.theme}
            greeting={greeting}
            points={data.points}
            canInstall={Boolean(deferredPrompt)}
            onInstall={installApp}
            onToggleTheme={() => setData((prev) => ({ ...prev, settings: { ...prev.settings, theme: prev.settings.theme === 'light' ? 'dark' : 'light' } }))}
            onQuickAdd={() => {
              setEditingGoal(null);
              setShowGoalForm(true);
            }}
          />

          <AnimatePresence mode="wait">
            <motion.section
              key={view}
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              {view === 'dashboard' && (
                <Dashboard
                  greeting={greeting}
                  quote={quotes[new Date().getDate() % quotes.length]}
                  activeCount={activeGoals.length}
                  completedCount={completedGoals.length}
                  overallProgress={overallProgress}
                  streak={currentStreak}
                  todaysTasks={todaysTasks}
                  upcoming={upcoming}
                  goals={activeGoals.slice(0, 3)}
                  habits={data.habits}
                  allGoals={data.goals}
                  onQuickAdd={() => setShowGoalForm(true)}
                  onOpenGoal={setSelectedGoal}
                  onToggleTask={toggleTask}
                  onToggleHabit={toggleHabit}
                  onGo={(next) => setView(next)}
                />
              )}
              {view === 'goals' && (
                <GoalsView
                  goals={visibleGoals}
                  search={search}
                  setSearch={setSearch}
                  categoryFilter={categoryFilter}
                  setCategoryFilter={setCategoryFilter}
                  historyFilter={historyFilter}
                  setHistoryFilter={setHistoryFilter}
                  historyEvents={historyEvents}
                  onOpenGoal={setSelectedGoal}
                  onQuickAdd={() => setShowGoalForm(true)}
                />
              )}
              {view === 'habits' && <HabitsView habits={data.habits} goals={data.goals} onToggleHabit={toggleHabit} onOpenGoal={setSelectedGoal} />}
              {view === 'timeline' && <TimelineView goals={data.goals} onOpenGoal={setSelectedGoal} />}
              {view === 'analytics' && <AnalyticsView goals={data.goals} habits={data.habits} overallProgress={overallProgress} streak={currentStreak} />}
              {view === 'achievements' && <AchievementsView goals={data.goals} habits={data.habits} points={data.points} overallProgress={overallProgress} />}
              {view === 'profile' && (
                <ProfileView
                  data={data}
                  canInstall={Boolean(deferredPrompt)}
                  onInstall={installApp}
                  onEnableNotifications={enableNotifications}
                  onUpdateSettings={(settings) => setData((prev) => ({ ...prev, settings: { ...prev.settings, ...settings } }))}
                  onReset={() => setData({ ...seedData(), settings: { ...seedData().settings, onboarded: true, theme: data.settings.theme } })}
                />
              )}
            </motion.section>
          </AnimatePresence>
        </main>
      </div>

      <MobileNav current={view} onChange={setView} onQuickAdd={() => setShowGoalForm(true)} />

      <AnimatePresence>
        {selectedGoal && (
          <GoalDetails
            goal={selectedGoal}
            onClose={() => setSelectedGoal(null)}
            onEdit={(goal) => {
              setEditingGoal(goal);
              setShowGoalForm(true);
            }}
            onArchive={archiveGoal}
            onDelete={deleteGoal}
            onToggleTask={toggleTask}
            onToggleMilestone={toggleMilestone}
          />
        )}
        {showGoalForm && (
          <GoalFormModal
            goal={editingGoal}
            onClose={() => {
              setShowGoalForm(false);
              setEditingGoal(null);
            }}
            onSave={saveGoal}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`flex items-center gap-2 ${compact ? 'flex-col' : ''}`}>
      <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-emerald-400 text-2xl text-white shadow-lg shadow-sky-500/25">◎</div>
      {!compact && <span className="text-xl font-black tracking-tight text-sky-800 dark:text-white">GoalFlow</span>}
    </div>
  );
}

function NavButton({ item, active, onClick }: { item: { id: View; label: string; icon: string }; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`group grid h-14 w-14 place-items-center rounded-2xl text-xl transition ${active ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/25' : 'text-slate-500 hover:bg-white/70 hover:text-sky-700 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white'}`} aria-label={item.label}>
      <span>{item.icon}</span>
    </button>
  );
}

function TopBar({ theme, greeting, points, canInstall, onInstall, onToggleTheme, onQuickAdd }: { theme: ThemeMode; greeting: string; points: number; canInstall: boolean; onInstall: () => void; onToggleTheme: () => void; onQuickAdd: () => void }) {
  return (
    <header className="mb-5 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="lg:hidden"><Logo /></div>
        <p className="mt-3 hidden text-sm font-semibold uppercase tracking-[0.22em] text-sky-700/70 dark:text-sky-200/70 lg:block">Premium productivity flow</p>
        <h1 className="mt-1 truncate text-2xl font-black tracking-tight sm:text-4xl lg:text-5xl">{greeting}</h1>
      </div>
      <div className="flex items-center gap-2">
        {canInstall && <button onClick={onInstall} className="hidden rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-bold text-white shadow-xl shadow-emerald-500/25 sm:block">Install App</button>}
        <button onClick={onQuickAdd} className="hidden rounded-2xl bg-slate-950 px-4 py-3 text-sm font-bold text-white shadow-xl shadow-slate-900/20 dark:bg-white dark:text-slate-950 sm:block">Quick Add</button>
        <button onClick={onToggleTheme} className="grid h-12 w-12 place-items-center rounded-2xl border border-white/60 bg-white/70 text-xl shadow-lg shadow-sky-900/10 backdrop-blur-xl transition hover:scale-105 dark:border-white/10 dark:bg-white/10">{theme === 'light' ? '🌙' : '☀️'}</button>
        <div className="relative grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-amber-200 to-emerald-200 text-xl shadow-lg dark:from-teal-700 dark:to-sky-700">🧑🏽<span className="absolute -right-1 -top-1 rounded-full bg-amber-400 px-1.5 text-[10px] font-black text-slate-900">{Math.floor(points / 100)}</span></div>
      </div>
    </header>
  );
}

function Dashboard(props: { greeting: string; quote: string; activeCount: number; completedCount: number; overallProgress: number; streak: number; todaysTasks: Array<GoalTask & { goalId: string; goalTitle: string; category: Category }>; upcoming: Goal[]; goals: Goal[]; habits: Habit[]; allGoals: Goal[]; onQuickAdd: () => void; onOpenGoal: (goal: Goal) => void; onToggleTask: (goalId: string, taskId: string) => void; onToggleHabit: (habitId: string) => void; onGo: (view: View) => void }) {
  const completedToday = props.habits.filter((habit) => habit.completedDates.includes(todayIso())).length;
  return (
    <div className="grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
      <div className="space-y-5">
        <PremiumHero quote={props.quote} progress={props.overallProgress} streak={props.streak} onQuickAdd={props.onQuickAdd} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MetricCard title="Active Goals" value={props.activeCount} icon="🎯" tone="sky" />
          <MetricCard title="Completed" value={props.completedCount} icon="🏆" tone="emerald" />
          <MetricCard title="Progress" value={`${props.overallProgress}%`} icon="↗" tone="amber" />
          <MetricCard title="Streak" value={`${props.streak}d`} icon="🔥" tone="rose" />
        </div>
        <SectionHeader title="Today’s Tasks" action="View habits" onAction={() => props.onGo('habits')} />
        <div className="grid gap-3 md:grid-cols-2">
          {props.todaysTasks.slice(0, 4).map((task) => (
            <motion.button whileTap={{ scale: 0.98 }} onClick={() => props.onToggleTask(task.goalId, task.id)} key={task.id} className="flex items-center gap-3 rounded-[1.6rem] border border-white/60 bg-white/75 p-4 text-left shadow-xl shadow-sky-900/8 backdrop-blur-xl dark:border-white/10 dark:bg-white/8">
              <span className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${categoryGradient(task.category)} text-xl text-white shadow-lg`}>✓</span>
              <span className="min-w-0 flex-1"><span className="block font-black">{task.title}</span><span className="block truncate text-sm text-slate-500 dark:text-white/55">{task.goalTitle}</span></span>
              <span className={`grid h-8 w-8 place-items-center rounded-full ${task.completed ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500 dark:bg-white/10'}`}>{task.completed ? '✓' : ''}</span>
            </motion.button>
          ))}
        </div>
        <SectionHeader title="Goal Flow" action="All goals" onAction={() => props.onGo('goals')} />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {props.goals.map((goal) => <GoalCard key={goal.id} goal={goal} onOpen={props.onOpenGoal} />)}
        </div>
      </div>
      <div className="space-y-5">
        <GlassCard className="p-5">
          <SectionHeader title="Goal Completion" />
          <div className="flex items-center justify-between gap-4">
            <ProgressRing value={props.overallProgress} size={138} />
            <div className="space-y-3">
              <p className="text-sm text-slate-500 dark:text-white/60">Overall completion percentage across every active journey.</p>
              <div className="rounded-2xl bg-sky-50 p-3 dark:bg-white/5"><span className="text-2xl font-black text-sky-700 dark:text-sky-200">{props.completedCount}</span><span className="ml-2 text-sm">goals completed</span></div>
            </div>
          </div>
        </GlassCard>
        <GlassCard className="p-5">
          <SectionHeader title="Daily Habits" action={`${completedToday}/${props.habits.length}`} onAction={() => props.onGo('habits')} />
          <div className="space-y-3">
            {props.habits.slice(0, 4).map((habit) => {
              const goal = props.allGoals.find((item) => item.id === habit.goalId);
              const done = habit.completedDates.includes(todayIso());
              return <button key={habit.id} onClick={() => props.onToggleHabit(habit.id)} className="flex w-full items-center gap-3 rounded-3xl bg-white/70 p-3 text-left shadow-lg shadow-sky-900/5 dark:bg-white/7"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-sky-100 text-xl dark:bg-white/10">{habit.icon}</span><span className="flex-1"><span className="block font-black">{habit.title}</span><span className="text-xs text-slate-500 dark:text-white/50">{goal?.title ?? 'Goal'} · {habit.streak} day streak</span></span><span className={`grid h-9 w-9 place-items-center rounded-full ${done ? 'bg-teal-500 text-white' : 'bg-slate-200 dark:bg-white/10'}`}>✓</span></button>;
            })}
          </div>
        </GlassCard>
        <GlassCard className="p-5">
          <SectionHeader title="Upcoming Deadlines" action="Timeline" onAction={() => props.onGo('timeline')} />
          <div className="space-y-3">
            {props.upcoming.map((goal) => <DeadlineRow key={goal.id} goal={goal} />)}
          </div>
        </GlassCard>
        <IllustrationCard title="Base Camp - Everest Goal" subtitle="Milestones turn big dreams into visible next steps." />
      </div>
    </div>
  );
}

function PremiumHero({ quote, progress, streak, onQuickAdd }: { quote: string; progress: number; streak: number; onQuickAdd: () => void }) {
  return (
    <GlassCard className="relative overflow-hidden p-5 sm:p-7">
      <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-emerald-300/30 blur-2xl" />
      <div className="relative grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <div className="inline-flex rounded-full bg-sky-100 px-3 py-1 text-xs font-black uppercase tracking-[0.18em] text-sky-700 dark:bg-white/10 dark:text-sky-200">Flow mode active</div>
          <h2 className="mt-4 max-w-xl text-3xl font-black tracking-tight sm:text-5xl">Design your goals. Protect your rhythm.</h2>
          <div className="mt-5 rounded-[1.4rem] bg-sky-50/80 p-4 shadow-inner dark:bg-white/8"><span className="text-3xl text-sky-600">“</span><span className="text-lg font-bold">{quote}</span><p className="mt-1 text-sm text-slate-500 dark:text-white/55">- GoalFlow</p></div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={onQuickAdd} className="rounded-2xl bg-gradient-to-r from-sky-600 to-teal-500 px-5 py-3 font-black text-white shadow-xl shadow-teal-600/25 transition hover:-translate-y-0.5">+ Quick Add Goal</button>
            <span className="rounded-2xl bg-amber-100 px-5 py-3 font-black text-amber-700 dark:bg-amber-400/15 dark:text-amber-200">🔥 {streak} day streak</span>
          </div>
        </div>
        <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }} className="mx-auto"><ProgressRing value={progress} size={172} label="Overall" /></motion.div>
      </div>
    </GlassCard>
  );
}

function MetricCard({ title, value, icon, tone }: { title: string; value: string | number; icon: string; tone: 'sky' | 'emerald' | 'amber' | 'rose' }) {
  const tones = { sky: 'from-sky-500 to-blue-600', emerald: 'from-emerald-500 to-teal-500', amber: 'from-amber-400 to-orange-500', rose: 'from-rose-400 to-amber-400' };
  return <GlassCard className="p-4"><div className={`mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${tones[tone]} text-xl text-white shadow-lg`}>{icon}</div><p className="text-sm text-slate-500 dark:text-white/55">{title}</p><p className="text-3xl font-black tracking-tight">{value}</p></GlassCard>;
}

function GoalsView(props: { goals: Goal[]; search: string; setSearch: (value: string) => void; categoryFilter: Category | 'All'; setCategoryFilter: (value: Category | 'All') => void; historyFilter: HistoryEvent['type'] | 'all'; setHistoryFilter: (value: HistoryEvent['type'] | 'all') => void; historyEvents: Array<HistoryEvent & { goalTitle: string }>; onOpenGoal: (goal: Goal) => void; onQuickAdd: () => void }) {
  return (
    <div className="space-y-5">
      <GlassCard className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div><h2 className="text-3xl font-black">My Goals</h2><p className="text-slate-500 dark:text-white/55">Create, edit, archive, delete, search, and celebrate your goals.</p></div>
          <button onClick={props.onQuickAdd} className="rounded-2xl bg-sky-600 px-5 py-3 font-black text-white shadow-xl shadow-sky-600/25">+ Create Goal</button>
        </div>
        <div className="mt-5 flex flex-col gap-3 md:flex-row">
          <input value={props.search} onChange={(event) => props.setSearch(event.target.value)} placeholder="Search goals or history" className="h-13 flex-1 rounded-2xl border border-slate-200 bg-white/80 px-4 font-semibold outline-none focus:border-sky-400 dark:border-white/10 dark:bg-white/10" />
          <select value={props.categoryFilter} onChange={(event) => props.setCategoryFilter(event.target.value as Category | 'All')} className="h-13 rounded-2xl border border-slate-200 bg-white/80 px-4 font-semibold outline-none dark:border-white/10 dark:bg-slate-900">
            <option>All</option>{categories.map((category) => <option key={category.name}>{category.name}</option>)}
          </select>
        </div>
      </GlassCard>
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {(['All', ...categories.map((category) => category.name)] as Array<Category | 'All'>).map((category) => <button key={category} onClick={() => props.setCategoryFilter(category)} className={`shrink-0 rounded-full px-4 py-2 font-bold transition ${props.categoryFilter === category ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/25' : 'bg-white/70 text-slate-600 dark:bg-white/8 dark:text-white/70'}`}>{category}</button>)}
      </div>
      {props.goals.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{props.goals.map((goal) => <GoalCard key={goal.id} goal={goal} onOpen={props.onOpenGoal} />)}</div> : <EmptyState title="No goals match your flow" text="Try a different category or create your next inspiring goal." action="Create Goal" onAction={props.onQuickAdd} />}
      <GlassCard className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><SectionHeader title="Goal History" /><select value={props.historyFilter} onChange={(event) => props.setHistoryFilter(event.target.value as HistoryEvent['type'] | 'all')} className="rounded-2xl border border-slate-200 bg-white/80 px-3 py-2 font-semibold dark:border-white/10 dark:bg-slate-900"><option value="all">All history</option><option value="created">Created</option><option value="updated">Updated</option><option value="milestone">Milestones</option><option value="task">Tasks</option><option value="completed">Completed</option><option value="archived">Archived</option></select></div>
        <div className="mt-4 space-y-3">{props.historyEvents.slice(0, 8).map((event) => <div key={event.id} className="flex gap-3 rounded-2xl bg-white/65 p-3 dark:bg-white/7"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-200">✦</span><div><p className="font-bold">{event.text}</p><p className="text-xs text-slate-500 dark:text-white/50">{event.goalTitle} · {new Date(event.date).toLocaleString()}</p></div></div>)}</div>
      </GlassCard>
    </div>
  );
}

function GoalCard({ goal, onOpen }: { goal: Goal; onOpen: (goal: Goal) => void }) {
  return (
    <motion.button layout whileHover={{ y: -5 }} whileTap={{ scale: 0.98 }} onClick={() => onOpen(goal)} className={`relative overflow-hidden rounded-[2rem] bg-gradient-to-br ${categoryGradient(goal.category)} p-5 text-left text-white shadow-2xl shadow-sky-900/14`}>
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/20 blur-2xl" />
      <div className="relative flex items-start justify-between gap-3"><span className="grid h-13 w-13 place-items-center rounded-2xl bg-white/20 text-2xl backdrop-blur">{goal.icon}</span><span className="rounded-full bg-white/20 px-3 py-1 text-xs font-black backdrop-blur">{goal.priority}</span></div>
      <h3 className="relative mt-4 text-2xl font-black tracking-tight">{goal.title}</h3>
      <div className="relative mt-3 flex items-center justify-between text-sm font-bold text-white/80"><span>Progress bar</span><span>{goal.progress}%</span></div>
      <div className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-white/25"><motion.div initial={{ width: 0 }} animate={{ width: `${goal.progress}%` }} className="h-full rounded-full bg-white shadow-lg" /></div>
      <div className="relative mt-5 flex items-center justify-between"><span className="text-sm text-white/75">{goal.category}</span><span className="rounded-full bg-black/10 px-3 py-1 text-xs font-black">Due {displayDate(goal.deadline)}</span></div>
    </motion.button>
  );
}

function HabitsView({ habits, goals, onToggleHabit, onOpenGoal }: { habits: Habit[]; goals: Goal[]; onToggleHabit: (habitId: string) => void; onOpenGoal: (goal: Goal) => void }) {
  return (
    <div className="space-y-5">
      <GlassCard className="p-5"><h2 className="text-3xl font-black">Daily Habits</h2><p className="text-slate-500 dark:text-white/55">Recurring tasks linked to the goals that matter most today.</p></GlassCard>
      <div className="grid gap-4 md:grid-cols-2">{habits.map((habit) => { const goal = goals.find((item) => item.id === habit.goalId); const done = habit.completedDates.includes(todayIso()); return <motion.div key={habit.id} whileHover={{ y: -4 }} className="rounded-[2rem] border border-white/60 bg-white/75 p-4 shadow-xl shadow-sky-900/8 backdrop-blur-xl dark:border-white/10 dark:bg-white/8"><div className="flex items-center gap-4"><span className="grid h-16 w-16 place-items-center rounded-[1.4rem] bg-sky-100 text-3xl dark:bg-white/10">{habit.icon}</span><div className="flex-1"><h3 className="text-xl font-black">{habit.title}</h3><button onClick={() => goal && onOpenGoal(goal)} className="text-left text-sm font-bold text-sky-700 dark:text-sky-200">{goal?.title ?? 'Linked goal'}</button></div><button onClick={() => onToggleHabit(habit.id)} className={`grid h-12 w-12 place-items-center rounded-full text-xl font-black ${done ? 'bg-teal-500 text-white shadow-lg shadow-teal-500/25' : 'bg-slate-200 text-slate-500 dark:bg-white/10 dark:text-white/50'}`}>✓</button></div><div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 p-3 dark:bg-white/5"><span className="text-sm text-slate-500 dark:text-white/55">Current streak</span><span className="text-2xl font-black text-sky-700 dark:text-sky-200">{habit.streak} days</span></div></motion.div>; })}</div>
    </div>
  );
}

function TimelineView({ goals, onOpenGoal }: { goals: Goal[]; onOpenGoal: (goal: Goal) => void }) {
  const now = new Date();
  const monthDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const startDay = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  const days = Array.from({ length: startDay + monthDays }, (_, index) => (index < startDay ? 0 : index - startDay + 1));
  const sorted = [...goals].filter((goal) => !goal.archived).sort((a, b) => daysUntil(a.deadline) - daysUntil(b.deadline));
  return (
    <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
      <GlassCard className="p-5"><SectionHeader title="Calendar" /><div className="mt-4 grid grid-cols-7 gap-2 text-center text-sm font-black text-slate-500 dark:text-white/60">{['Su','Mo','Tu','We','Th','Fr','Sa'].map((day) => <span key={day}>{day}</span>)}</div><div className="mt-3 grid grid-cols-7 gap-2">{days.map((day, index) => { const hasGoal = goals.some((goal) => new Date(`${goal.deadline}T12:00:00`).getDate() === day && new Date(`${goal.deadline}T12:00:00`).getMonth() === now.getMonth()); const today = day === now.getDate(); return <div key={`${day}-${index}`} className={`relative grid aspect-square place-items-center rounded-2xl text-sm font-black ${today ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/25' : day ? 'bg-white/70 dark:bg-white/8' : 'bg-transparent'} ${hasGoal && !today ? 'text-emerald-700 dark:text-emerald-200' : ''}`}>{day || ''}{hasGoal && <span className="absolute bottom-2 h-1.5 w-1.5 rounded-full bg-amber-400" />}</div>; })}</div></GlassCard>
      <div className="space-y-5"><GlassCard className="p-5"><SectionHeader title="Goal Timeline" /><div className="mt-4 space-y-3">{sorted.map((goal) => <button key={goal.id} onClick={() => onOpenGoal(goal)} className="flex w-full items-center gap-3 rounded-3xl bg-white/70 p-4 text-left shadow-lg shadow-sky-900/5 dark:bg-white/7"><span className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${categoryGradient(goal.category)} text-xl text-white`}>{goal.icon}</span><span className="flex-1"><span className="block font-black">{goal.title}</span><span className="text-sm text-slate-500 dark:text-white/55">Upcoming {displayDate(goal.deadline)} · {Math.max(0, daysUntil(goal.deadline))} days</span></span><span className="font-black text-sky-700 dark:text-sky-200">{goal.progress}%</span></button>)}</div></GlassCard><IllustrationCard title="Timeline organization" subtitle="See every deadline, milestone, and next action in one calm view." /></div>
    </div>
  );
}

function AnalyticsView({ goals, habits, overallProgress, streak }: { goals: Goal[]; habits: Habit[]; overallProgress: number; streak: number }) {
  const weekly = [22, 44, 30, 58, 70, 48, 63];
  const monthly = [72, 68, 32, 69, 104, 92, 55];
  const categoryCounts = categories.map((category) => goals.filter((goal) => goal.category === category.name).length);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><MetricCard title="Overall" value={`${overallProgress}%`} icon="◎" tone="sky" /><MetricCard title="Streak" value={`${streak}d`} icon="🔥" tone="rose" /><MetricCard title="Habits" value={habits.length} icon="☑" tone="emerald" /><MetricCard title="Goals" value={goals.length} icon="🎯" tone="amber" /></div>
      <div className="grid gap-5 lg:grid-cols-2"><GlassCard className="p-5"><SectionHeader title="Weekly completion trend" /><LineChart values={weekly} /></GlassCard><GlassCard className="p-5"><SectionHeader title="Monthly goal completion" /><BarChart values={monthly} /></GlassCard></div>
      <div className="grid gap-5 lg:grid-cols-2"><GlassCard className="p-5"><SectionHeader title="Donut, animated" /><div className="flex items-center gap-5"><Donut value={overallProgress} /><div><h3 className="text-2xl font-black">Completion mix</h3><p className="text-slate-500 dark:text-white/55">Blue for active progress, emerald for locked-in wins, amber for momentum rewards.</p></div></div></GlassCard><GlassCard className="p-5"><SectionHeader title="Category Focus" /><BarChart values={categoryCounts.map((n) => n * 20 + 12)} labels={categories.map((c) => c.name.slice(0, 2))} /></GlassCard></div>
    </div>
  );
}

function AchievementsView({ goals, habits, points, overallProgress }: { goals: Goal[]; habits: Habit[]; points: number; overallProgress: number }) {
  const maxStreak = habits.length ? Math.max(...habits.map((habit) => habit.streak)) : 0;
  const badges = [
    { title: 'Streak Master', subtitle: '30 days', icon: '🏅', unlocked: maxStreak >= 30 },
    { title: 'First Goal Done', subtitle: 'Complete one goal', icon: '🛡️', unlocked: goals.some((goal) => goal.progress === 100) },
    { title: 'Fitness Champ', subtitle: '70% fitness goal', icon: '🏃🏽', unlocked: goals.some((goal) => goal.category === 'Fitness' && goal.progress >= 70) },
    { title: 'Milestone Maker', subtitle: 'Finish 3 milestones', icon: '⭐', unlocked: goals.flatMap((goal) => goal.milestones).filter((m) => m.completed).length >= 3 },
    { title: 'Flow Architect', subtitle: '4 active goals', icon: '🏗️', unlocked: goals.filter((goal) => !goal.archived).length >= 4 },
    { title: 'Focus Royalty', subtitle: '900 reward points', icon: '👑', unlocked: points >= 900 },
  ];
  return (
    <div className="space-y-5">
      <GlassCard className="p-5"><div className="flex items-center justify-between gap-4"><div><h2 className="text-3xl font-black">Achievements</h2><p className="text-slate-500 dark:text-white/55">Ready to conquer today’s study goals, {USER_NAME}?</p></div><div className="grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-amber-300 to-emerald-300 text-3xl">🧑🏽</div></div></GlassCard>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{badges.map((badge) => <motion.div key={badge.title} whileHover={{ y: -5, rotate: badge.unlocked ? -1 : 0 }} className={`rounded-[2rem] border p-5 text-center shadow-xl backdrop-blur-xl ${badge.unlocked ? 'border-amber-200 bg-white/80 shadow-amber-500/10 dark:border-amber-300/20 dark:bg-white/9' : 'border-white/50 bg-white/45 opacity-60 dark:border-white/10 dark:bg-white/5'}`}><div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-amber-200 to-teal-200 text-5xl shadow-inner">{badge.icon}</div><h3 className="mt-3 text-lg font-black">{badge.title}</h3><p className="text-sm text-slate-500 dark:text-white/55">{badge.subtitle} badge</p></motion.div>)}</div>
      <div className="grid gap-5 lg:grid-cols-2"><GlassCard className="p-5"><SectionHeader title="Today’s Progress" /><div className="flex items-center gap-5"><div className="grid h-28 w-28 place-items-center rounded-[2rem] bg-gradient-to-br from-rose-300 to-amber-200 text-5xl shadow-inner">🏋🏽</div><div className="flex-1 space-y-3"><MiniBar label="Study" value={70} /><MiniBar label="Fitness" value={20} /><MiniBar label="Other" value={10} /></div></div></GlassCard><div className="overflow-hidden rounded-[2rem] bg-gradient-to-br from-sky-700 to-emerald-500 p-5 text-white shadow-2xl shadow-teal-900/20"><div className="flex items-center gap-4"><span className="text-6xl">🏅</span><div><h3 className="text-3xl font-black">First Milestone Reached!</h3><p className="text-white/75">Your reward level is {Math.floor(points / 100)} with {overallProgress}% overall flow.</p></div></div></div></div>
    </div>
  );
}

function ProfileView({ data, canInstall, onInstall, onEnableNotifications, onUpdateSettings, onReset }: { data: GoalFlowData; canInstall: boolean; onInstall: () => void; onEnableNotifications: () => void; onUpdateSettings: (settings: Partial<Settings>) => void; onReset: () => void }) {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="overflow-hidden rounded-[2.2rem] bg-slate-950 text-white shadow-2xl shadow-slate-900/30 dark:bg-black"><div className="relative h-36 bg-gradient-to-br from-teal-600 via-sky-700 to-slate-900"><div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-emerald-300/30" /><div className="absolute left-6 top-6 rounded-full bg-white/10 p-3 backdrop-blur">🔔</div></div><div className="-mt-14 px-6 pb-6 text-center"><div className="mx-auto grid h-28 w-28 place-items-center rounded-full border-8 border-slate-950 bg-gradient-to-br from-amber-200 to-sky-200 text-6xl">🧑🏽</div><h2 className="mt-3 text-3xl font-black">{USER_NAME}</h2><p className="text-white/55">{data.points} reward points · GoalFlow Pro mindset</p></div></div>
      <GlassCard className="p-5"><SectionHeader title="Theme Settings" /><div className="mt-4 grid gap-3 sm:grid-cols-3"><button onClick={() => onUpdateSettings({ theme: 'light' })} className={`rounded-2xl p-4 font-black ${data.settings.theme === 'light' ? 'bg-sky-600 text-white' : 'bg-white/70 dark:bg-white/8'}`}>☀️ Light</button><button onClick={() => onUpdateSettings({ theme: 'dark' })} className={`rounded-2xl p-4 font-black ${data.settings.theme === 'dark' ? 'bg-sky-600 text-white' : 'bg-white/70 dark:bg-white/8'}`}>🌙 Dark</button><button onClick={() => onUpdateSettings({ accent: data.settings.accent === 'blue' ? 'emerald' : data.settings.accent === 'emerald' ? 'amber' : 'blue' })} className="rounded-2xl bg-gradient-to-r from-sky-500 via-emerald-400 to-amber-300 p-4 font-black text-white">Accent: {data.settings.accent}</button></div></GlassCard>
      <SettingsRow icon="🏆" title="Achievements" subtitle="View badges and rewards" />
      <SettingsRow icon="🔔" title="Notification Settings" subtitle={data.settings.notifications ? 'Daily reminders enabled' : 'Enable local browser reminders'} action={<button onClick={onEnableNotifications} className="rounded-xl bg-emerald-500 px-3 py-2 text-sm font-black text-white">Enable</button>} />
      <SettingsRow icon="⬇️" title="Install GoalFlow" subtitle="Add the PWA to your device home screen" action={canInstall ? <button onClick={onInstall} className="rounded-xl bg-sky-600 px-3 py-2 text-sm font-black text-white">Install</button> : <span className="text-sm font-bold text-slate-400">Ready</span>} />
      <SettingsRow icon="🧹" title="Reset demo data" subtitle="Restore the polished starter goals and habits" action={<button onClick={onReset} className="rounded-xl bg-rose-500 px-3 py-2 text-sm font-black text-white">Reset</button>} />
    </div>
  );
}

function GoalDetails({ goal, onClose, onEdit, onArchive, onDelete, onToggleTask, onToggleMilestone }: { goal: Goal; onClose: () => void; onEdit: (goal: Goal) => void; onArchive: (goalId: string) => void; onDelete: (goalId: string) => void; onToggleTask: (goalId: string, taskId: string) => void; onToggleMilestone: (goalId: string, milestoneId: string) => void }) {
  return <Modal onClose={onClose}><div className="space-y-5"><div className="flex items-center justify-between gap-3"><button onClick={onClose} className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-2xl dark:bg-white/10">‹</button><h2 className="text-2xl font-black">Goal Details</h2><button onClick={() => onEdit(goal)} className="rounded-2xl bg-sky-600 px-4 py-2 font-black text-white">Edit</button></div><div><h3 className="text-4xl font-black tracking-tight">{goal.title}</h3><div className="mt-3 flex flex-wrap gap-2"><span className={`rounded-full px-3 py-1 text-sm font-black ${priorityStyle(goal.priority)}`}>{goal.priority}</span><span className="rounded-full bg-sky-100 px-3 py-1 text-sm font-black text-sky-700 dark:bg-white/10 dark:text-sky-200">{goal.category}</span><span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-black text-amber-700 dark:bg-amber-400/15 dark:text-amber-200">Due {displayDate(goal.deadline)}</span></div><div className="mt-5"><div className="mb-2 flex justify-between font-bold"><span>Progress bar</span><span>{goal.progress}%</span></div><div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10"><motion.div initial={{ width: 0 }} animate={{ width: `${goal.progress}%` }} className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400" /></div></div></div><div><SectionHeader title="Milestones" /><div className="mt-3 space-y-3">{goal.milestones.map((milestone, index) => <button key={milestone.id} onClick={() => onToggleMilestone(goal.id, milestone.id)} className="flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left shadow-lg shadow-sky-900/8 dark:bg-white/8"><span className={`grid h-10 w-10 place-items-center rounded-full font-black ${milestone.completed ? 'bg-teal-500 text-white' : 'bg-slate-200 text-slate-500 dark:bg-white/10'}`}>{milestone.completed ? '✓' : index + 1}</span><span className="flex-1"><span className="block font-black">{milestone.title}</span><span className="text-sm text-slate-500 dark:text-white/50">{milestone.dueDate ? displayDate(milestone.dueDate) : 'No date'} · {milestone.completed ? 'Completed' : 'In progress'}</span></span></button>)}</div></div><div><SectionHeader title="Recurring Tasks" /><div className="mt-3 space-y-3">{goal.tasks.map((task) => <button key={task.id} onClick={() => onToggleTask(goal.id, task.id)} className="flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left shadow-lg shadow-sky-900/8 dark:bg-white/8"><span className={`grid h-10 w-10 place-items-center rounded-full font-black ${task.completed ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500 dark:bg-white/10'}`}>✓</span><span className="flex-1 font-black">{task.title}</span><span className="text-sm text-slate-500 dark:text-white/50">{task.recurring ? goal.recurring : 'Once'}</span></button>)}</div></div><IllustrationCard title="Motivational illustration" subtitle="A compass, a runner, and a clear path to your next milestone." /><div className="grid grid-cols-2 gap-3"><button onClick={() => onArchive(goal.id)} className="rounded-2xl bg-amber-100 px-4 py-3 font-black text-amber-700 dark:bg-amber-400/15 dark:text-amber-200">Archive</button><button onClick={() => onDelete(goal.id)} className="rounded-2xl bg-rose-500 px-4 py-3 font-black text-white">Delete</button></div></div></Modal>;
}

function GoalFormModal({ goal, onClose, onSave }: { goal: Goal | null; onClose: () => void; onSave: (goal: Goal) => void }) {
  const [title, setTitle] = useState(goal?.title ?? '');
  const [category, setCategory] = useState<Category>(goal?.category ?? 'Fitness');
  const [priority, setPriority] = useState<Priority>(goal?.priority ?? 'Medium');
  const [deadline, setDeadline] = useState(goal?.deadline ?? todayIso());
  const [recurring, setRecurring] = useState<Goal['recurring']>(goal?.recurring ?? 'Weekly');
  const [progress, setProgress] = useState(goal?.progress ?? 0);
  const [notes, setNotes] = useState(goal?.notes ?? '');
  const [milestones, setMilestones] = useState(goal?.milestones.map((m) => m.title).join(', ') ?? 'Milestone 1, Milestone 2, Milestone 3');
  const [tasks, setTasks] = useState(goal?.tasks.map((t) => t.title).join(', ') ?? 'Daily focus task, Weekly review');

  function submit(event: FormEvent) {
    event.preventDefault();
    const baseMilestones = milestones.split(',').map((item) => item.trim()).filter(Boolean).map((item, index) => ({ id: goal?.milestones[index]?.id ?? uid(), title: item, completed: goal?.milestones[index]?.completed ?? false, dueDate: goal?.milestones[index]?.dueDate ?? deadline }));
    const baseTasks = tasks.split(',').map((item) => item.trim()).filter(Boolean).map((item, index) => ({ id: goal?.tasks[index]?.id ?? uid(), title: item, completed: goal?.tasks[index]?.completed ?? false, recurring: recurring !== 'None' }));
    onSave(createGoal({ ...(goal ?? {}), title: title || 'Untitled Goal', category, priority, deadline, recurring, progress, notes, milestones: baseMilestones, tasks: baseTasks, history: goal?.history ?? undefined }));
  }

  return <Modal onClose={onClose}><form onSubmit={submit} className="space-y-4"><div className="flex items-center justify-between"><h2 className="text-3xl font-black">{goal ? 'Edit Goal' : 'Create Goal'}</h2><button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-xl dark:bg-white/10">×</button></div><Field label="Goal title"><input value={title} onChange={(e) => setTitle(e.target.value)} className="form-input" placeholder="Run Marathon" required /></Field><div className="grid gap-3 sm:grid-cols-2"><Field label="Category"><select value={category} onChange={(e) => setCategory(e.target.value as Category)} className="form-input">{categories.map((item) => <option key={item.name}>{item.name}</option>)}</select></Field><Field label="Priority"><select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className="form-input"><option>Low</option><option>Medium</option><option>High</option></select></Field></div><div className="grid gap-3 sm:grid-cols-2"><Field label="Deadline"><input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="form-input" /></Field><Field label="Recurring"><select value={recurring} onChange={(e) => setRecurring(e.target.value as Goal['recurring'])} className="form-input"><option>None</option><option>Daily</option><option>Weekly</option><option>Monthly</option></select></Field></div><Field label="Progress"><input type="range" min="0" max="100" value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="w-full accent-sky-600" /><div className="text-right text-sm font-black text-sky-700 dark:text-sky-200">{progress}%</div></Field><Field label="Milestones (comma separated)"><textarea value={milestones} onChange={(e) => setMilestones(e.target.value)} className="form-input min-h-20" /></Field><Field label="Recurring tasks (comma separated)"><textarea value={tasks} onChange={(e) => setTasks(e.target.value)} className="form-input min-h-20" /></Field><Field label="Notes"><textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="form-input min-h-24" placeholder="What makes this goal meaningful?" /></Field><button className="w-full rounded-2xl bg-gradient-to-r from-sky-600 to-emerald-500 px-5 py-4 font-black text-white shadow-xl shadow-sky-600/25">Save Goal</button></form></Modal>;
}

function Onboarding({ onFinish }: { onFinish: () => void }) {
  const [step, setStep] = useState(0);
  const slides = [
    { title: 'Welcome to GoalFlow', text: 'A premium home for your goals, habits, milestones, and momentum.', icon: '🎯' },
    { title: 'Track every small win', text: 'Animated rings, daily habits, timelines, analytics, and rewards keep your motivation visible.', icon: '✨' },
    { title: `Built for ${USER_NAME}`, text: 'Offline-first, installable, beautiful in light and dark mode, and ready whenever inspiration strikes.', icon: '🚀' },
  ];
  const slide = slides[step];
  return <div className="grid min-h-screen place-items-center overflow-hidden bg-[#eef7ff] p-5 text-slate-950 dark:bg-[#07171b] dark:text-white"><div className="absolute left-0 top-0 h-80 w-80 rounded-full bg-sky-300/40 blur-3xl" /><motion.div key={step} initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="relative w-full max-w-md rounded-[2.5rem] border border-white/60 bg-white/75 p-7 text-center shadow-2xl shadow-sky-900/12 backdrop-blur-2xl dark:border-white/10 dark:bg-white/8"><Logo /><motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 3 }} className="mx-auto mt-8 grid h-44 w-44 place-items-center rounded-[3rem] bg-gradient-to-br from-sky-500 to-emerald-400 text-7xl text-white shadow-2xl shadow-teal-600/25">{slide.icon}</motion.div><h1 className="mt-8 text-4xl font-black tracking-tight">{slide.title}</h1><p className="mt-3 text-lg text-slate-600 dark:text-white/65">{slide.text}</p><div className="mt-7 flex justify-center gap-2">{slides.map((_, index) => <span key={index} className={`h-2.5 rounded-full transition-all ${index === step ? 'w-9 bg-sky-600' : 'w-2.5 bg-slate-300 dark:bg-white/20'}`} />)}</div><button onClick={() => step === slides.length - 1 ? onFinish() : setStep(step + 1)} className="mt-7 w-full rounded-2xl bg-slate-950 px-5 py-4 font-black text-white shadow-xl dark:bg-white dark:text-slate-950">{step === slides.length - 1 ? 'Start Flowing' : 'Next'}</button></motion.div></div>;
}

function ProgressRing({ value, size = 120, label = 'Progress' }: { value: number; size?: number; label?: string }) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  return <div className="relative grid place-items-center" style={{ width: size, height: size }}><svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90"><circle cx={size / 2} cy={size / 2} r={r} stroke="currentColor" strokeWidth={stroke} fill="none" className="text-slate-200 dark:text-white/10" /><motion.circle cx={size / 2} cy={size / 2} r={r} stroke="url(#ringGradient)" strokeWidth={stroke} strokeLinecap="round" fill="none" pathLength="1" initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: 1 - value / 100 }} transition={{ duration: 1.2, ease: 'easeOut' }} strokeDasharray="1 1" /><defs><linearGradient id="ringGradient" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#0ea5e9" /><stop offset="1" stopColor="#10b981" /></linearGradient></defs></svg><div className="absolute text-center"><div className="text-3xl font-black">{value}%</div><div className="text-xs font-bold text-slate-500 dark:text-white/55">{label}</div></div></div>;
}

function GlassCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`rounded-[2rem] border border-white/60 bg-white/70 shadow-2xl shadow-sky-900/8 backdrop-blur-2xl dark:border-white/10 dark:bg-white/8 ${className}`}>{children}</motion.div>;
}

function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-black tracking-tight sm:text-2xl">{title}</h2>{action && <button onClick={onAction} className="text-sm font-black text-sky-700 dark:text-sky-200">{action}</button>}</div>;
}

function DeadlineRow({ goal }: { goal: Goal }) {
  const days = daysUntil(goal.deadline);
  return <div className="flex items-center gap-3 rounded-2xl bg-white/70 p-3 dark:bg-white/7"><span className={`h-3 w-3 rounded-full ${days <= 7 ? 'bg-amber-400' : 'bg-emerald-400'}`} /><span className="flex-1"><span className="block font-black">{goal.title}</span><span className="text-xs text-slate-500 dark:text-white/50">{displayDate(goal.deadline)}</span></span><span className="text-sm font-black text-sky-700 dark:text-sky-200">{days <= 0 ? 'Today' : `${days}d`}</span></div>;
}

function IllustrationCard({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-sky-700 via-teal-600 to-emerald-400 p-5 text-white shadow-2xl shadow-teal-900/20"><div className="absolute -right-10 top-0 h-32 w-32 rounded-full bg-white/20 blur-xl" /><div className="relative flex items-center gap-4"><div className="grid h-28 w-28 shrink-0 place-items-center rounded-[1.8rem] bg-white/20 text-6xl shadow-inner backdrop-blur">🧭</div><div><h3 className="text-2xl font-black leading-tight">{title}</h3><p className="mt-2 text-sm text-white/75">{subtitle}</p></div></div></div>;
}

function EmptyState({ title, text, action, onAction }: { title: string; text: string; action: string; onAction: () => void }) {
  return <GlassCard className="grid place-items-center p-10 text-center"><div className="grid h-24 w-24 place-items-center rounded-[2rem] bg-gradient-to-br from-sky-500 to-emerald-400 text-5xl text-white">🌱</div><h3 className="mt-5 text-2xl font-black">{title}</h3><p className="mt-2 max-w-md text-slate-500 dark:text-white/55">{text}</p><button onClick={onAction} className="mt-5 rounded-2xl bg-sky-600 px-5 py-3 font-black text-white shadow-xl shadow-sky-600/25">{action}</button></GlassCard>;
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return <motion.div className="fixed inset-0 z-50 grid place-items-end bg-slate-950/35 p-0 backdrop-blur-sm sm:place-items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}><motion.div onMouseDown={(event) => event.stopPropagation()} initial={{ y: 80, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 80, opacity: 0, scale: 0.96 }} className="max-h-[92vh] w-full overflow-y-auto rounded-t-[2.2rem] bg-[#f7fbff] p-5 shadow-2xl dark:bg-[#0b1d22] sm:max-w-2xl sm:rounded-[2.2rem]">{children}</motion.div></motion.div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block"><span className="mb-2 block text-sm font-black text-slate-600 dark:text-white/65">{label}</span>{children}</label>; }

function LineChart({ values }: { values: number[] }) {
  const points = values.map((value, index) => `${(index / (values.length - 1)) * 300},${110 - value}`).join(' ');
  return <svg viewBox="0 0 320 130" className="mt-4 h-52 w-full overflow-visible"><defs><linearGradient id="lineFill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#14b8a6" stopOpacity="0.35" /><stop offset="1" stopColor="#14b8a6" stopOpacity="0" /></linearGradient></defs><path d={`M0,120 L${points} L300,120 Z`} fill="url(#lineFill)" /><motion.polyline points={points} fill="none" stroke="#0f8bce" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4 }} />{values.map((value, index) => <circle key={index} cx={(index / (values.length - 1)) * 300} cy={110 - value} r="5" fill="#10b981" />)}</svg>;
}

function BarChart({ values, labels = ['Ju','Ma','Ma','Ju','Ju','Au','Da'] }: { values: number[]; labels?: string[] }) {
  const max = Math.max(...values, 1);
  return <div className="mt-4 flex h-56 items-end gap-3 rounded-3xl bg-white/50 p-4 dark:bg-white/5">{values.map((value, index) => <div key={index} className="flex flex-1 flex-col items-center gap-2"><motion.div initial={{ height: 0 }} animate={{ height: `${(value / max) * 150}px` }} transition={{ duration: 0.8, delay: index * 0.05 }} className="w-full rounded-t-xl bg-gradient-to-t from-sky-600 to-emerald-400 shadow-lg shadow-teal-600/15" /><span className="text-xs font-bold text-slate-500 dark:text-white/50">{labels[index] ?? index + 1}</span></div>)}</div>;
}

function Donut({ value }: { value: number }) { return <motion.div initial={{ rotate: -90 }} animate={{ rotate: 0 }} className="grid h-36 w-36 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#10b981 0 ${value}%, #3b82f6 ${value}% ${Math.min(100, value + 18)}%, #f5b82a ${Math.min(100, value + 18)}% 100%)` }}><div className="grid h-20 w-20 place-items-center rounded-full bg-white text-2xl font-black text-slate-950 dark:bg-slate-900 dark:text-white">{value}%</div></motion.div>; }
function MiniBar({ label, value }: { label: string; value: number }) { return <div><div className="mb-1 flex justify-between text-sm font-bold"><span>{label}</span><span>{value}%</span></div><div className="h-3 rounded-full bg-slate-200 dark:bg-white/10"><motion.div initial={{ width: 0 }} animate={{ width: `${value}%` }} className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-300" /></div></div>; }
function SettingsRow({ icon, title, subtitle, action }: { icon: string; title: string; subtitle: string; action?: React.ReactNode }) { return <GlassCard className="p-4"><div className="flex items-center gap-4"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-xl dark:bg-white/10">{icon}</span><div className="flex-1"><h3 className="font-black">{title}</h3><p className="text-sm text-slate-500 dark:text-white/55">{subtitle}</p></div>{action ?? <span className="text-2xl text-slate-400">›</span>}</div></GlassCard>; }

function MobileNav({ current, onChange, onQuickAdd }: { current: View; onChange: (view: View) => void; onQuickAdd: () => void }) {
  return <nav className="fixed bottom-0 left-0 right-0 z-40 px-3 pb-3 lg:hidden"><div className="mx-auto flex max-w-lg items-center justify-around rounded-[2rem] border border-white/70 bg-white/85 p-2 shadow-2xl shadow-sky-950/15 backdrop-blur-2xl dark:border-white/10 dark:bg-black/65">{navItems.slice(0, 2).map((item) => <button key={item.id} onClick={() => onChange(item.id)} className={`grid min-w-14 place-items-center rounded-2xl px-2 py-2 text-xs font-black ${current === item.id ? 'text-sky-700 dark:text-teal-300' : 'text-slate-500 dark:text-white/50'}`}><span className="text-2xl">{item.icon}</span>{item.label}</button>)}<button onClick={onQuickAdd} className="-mt-8 grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-sky-500 text-4xl text-white shadow-2xl shadow-teal-500/30">+</button>{navItems.slice(2).map((item) => <button key={item.id} onClick={() => onChange(item.id)} className={`grid min-w-14 place-items-center rounded-2xl px-2 py-2 text-xs font-black ${current === item.id ? 'text-sky-700 dark:text-teal-300' : 'text-slate-500 dark:text-white/50'}`}><span className="text-2xl">{item.icon}</span>{item.label}</button>)}</div></nav>;
}

function IOSBanner({ onClose }: { onClose: () => void }) { return <motion.div initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="fixed left-3 right-3 top-3 z-50 mx-auto max-w-xl rounded-3xl border border-white/70 bg-white/90 p-4 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/90"><div className="flex gap-3"><span className="text-2xl">📲</span><div className="flex-1"><p className="font-black">Install GoalFlow on iPhone</p><p className="text-sm text-slate-600 dark:text-white/60">Tap Share, then “Add to Home Screen” for the full app experience.</p></div><button onClick={onClose} className="font-black">×</button></div></motion.div>; }

function Confetti() { return <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">{Array.from({ length: 50 }).map((_, index) => <motion.span key={index} initial={{ y: -40, x: `${Math.random() * 100}vw`, rotate: 0, opacity: 1 }} animate={{ y: '110vh', rotate: 540, opacity: 0.9 }} transition={{ duration: 1.8 + Math.random(), ease: 'easeOut' }} className="absolute h-3 w-2 rounded-sm" style={{ background: ['#0ea5e9', '#10b981', '#f5b82a', '#ffffff'][index % 4], left: 0 }} />)}</div>; }

export default App;
