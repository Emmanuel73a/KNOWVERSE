export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
  isEarned: (stats: BadgeStats) => boolean;
  progress: (stats: BadgeStats) => { current: number; target: number };
}

export interface BadgeStats {
  totalCompleted: number;
  linguisticsCompleted: number;
  totalQuizzesPassed: number;
  totalSaved: number;
  streakCount: number;
  longestStreak: number;
  categoriesExploredCount: number;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'curious-mind',
    title: 'Curious Mind',
    description: 'Complete your first discovery and begin building a deliberate reading habit.',
    requirementLabel: '1 discovery read',
    isEarned: (s) => s.totalCompleted >= 1,
    progress: (s) => ({ current: Math.min(s.totalCompleted, 1), target: 1 }),
  },
  {
    id: 'word-explorer',
    title: 'Word Explorer',
    description: 'Explore three concepts inside English Language & Linguistics.',
    requirementLabel: '3 linguistics reads',
    isEarned: (s) => s.linguisticsCompleted >= 3,
    progress: (s) => ({ current: Math.min(s.linguisticsCompleted, 3), target: 3 }),
  },
  {
    id: 'linguistics-enthusiast',
    title: 'Linguistics Enthusiast',
    description: 'Deepen your command of language across six Linguistics discoveries.',
    requirementLabel: '6 linguistics reads',
    isEarned: (s) => s.linguisticsCompleted >= 6,
    progress: (s) => ({ current: Math.min(s.linguisticsCompleted, 6), target: 6 }),
  },
  {
    id: 'knowledge-seeker',
    title: 'Knowledge Seeker',
    description: 'Pass five discovery comprehension quizzes to verify understanding.',
    requirementLabel: '5 quizzes passed',
    isEarned: (s) => s.totalQuizzesPassed >= 5,
    progress: (s) => ({ current: Math.min(s.totalQuizzesPassed, 5), target: 5 }),
  },
  {
    id: 'intellectual-explorer',
    title: 'Intellectual Explorer',
    description: 'Save five meaningful concepts to your personal archive for future reflection.',
    requirementLabel: '5 saved concepts',
    isEarned: (s) => s.totalSaved >= 5,
    progress: (s) => ({ current: Math.min(s.totalSaved, 5), target: 5 }),
  },
  {
    id: 'seven-day-streak',
    title: 'Seven Day Streak',
    description: 'Return to KNOWVERSE for seven consecutive days of quiet inquiry.',
    requirementLabel: '7-day streak',
    isEarned: (s) => Math.max(s.streakCount, s.longestStreak) >= 7,
    progress: (s) => ({ current: Math.min(Math.max(s.streakCount, s.longestStreak), 7), target: 7 }),
  },
  {
    id: 'multidisciplinary-thinker',
    title: 'Multidisciplinary Thinker',
    description: 'Read at least one discovery across five distinct knowledge disciplines.',
    requirementLabel: '5 categories explored',
    isEarned: (s) => s.categoriesExploredCount >= 5,
    progress: (s) => ({ current: Math.min(s.categoriesExploredCount, 5), target: 5 }),
  },
];
