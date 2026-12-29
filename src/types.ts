export type CategoryId =
  | 'linguistics'
  | 'literature'
  | 'science'
  | 'history'
  | 'philosophy'
  | 'economics'
  | 'arts';

export type DifficultyLevel = 'foundational' | 'intermediate' | 'advanced';

export type QuestionType = 'multiple_choice' | 'true_false' | 'fill_blank';

export interface QuizQuestion {
  type: QuestionType;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface DiscoveryExample {
  title: string;
  detail: string;
}

export interface Discovery {
  id: string;
  title: string;
  categoryId: CategoryId;
  subcategory: string;
  isLinguistCorner: boolean;
  difficulty: DifficultyLevel;
  pronunciation?: string;
  etymology?: string;
  readTimeMinutes: number;
  publishedDate: string; // YYYY-MM-DD
  concept: string;
  deepExplanation: string;
  interestingExample: string;
  realWorldApplication: string;
  examples?: DiscoveryExample[];
  didYouKnow: string;
  whyItMatters: string;
  epistemicNote: string;
  questions: QuizQuestion[];
  furtherExploration: string[];
  references: string[];
  authorUid?: string;
  sourceType: 'curated' | 'ai_generated';
  isFeaturedDaily?: boolean;
  popularityScore?: number;
}

export interface CategoryMeta {
  id: CategoryId;
  letter: string;
  name: string;
  shortName: string;
  description: string;
  isPrimary?: boolean;
  imageUrl?: string;
  imageAlt?: string;
  subcategories: string[];
  accentHex: string;
}

export type DailyGoal = '1_daily' | '2_deep' | '3_explorer';
export type ThemeMode = 'light' | 'dark' | 'system';
export type NotificationFrequency = 'daily' | 'weekdays' | 'weekends';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  streakCount: number;
  longestStreak: number;
  lastReadDate: string;
  totalCompleted: number;
  totalQuizzesPassed: number;
  totalSaved: number;
  categoriesExploredCount: number;
  preferredCategories: CategoryId[];
  dailyGoal: DailyGoal;
  theme: ThemeMode;
  notificationEnabled: boolean;
  notificationTime: string;
  notificationFrequency: NotificationFrequency;
  eveningReviewEnabled: boolean;
  eveningReviewTime: string;
}

export interface BookmarkRecord {
  userId: string;
  discoveryId: string;
  title: string;
  categoryId: CategoryId;
  subcategory: string;
  difficulty: DifficultyLevel;
  concept: string;
}

export interface ProgressRecord {
  userId: string;
  discoveryId: string;
  title: string;
  categoryId: CategoryId;
  completed: boolean;
  completedDate: string;
  quizBestScore: number;
  quizAttempts: number;
  quizPassed: boolean;
  note: string;
}

export interface FlashcardRecord {
  id: string;
  userId: string;
  discoveryId: string;
  front: string;
  back: string;
  categoryId: CategoryId;
  mastered: boolean;
  reviewCount: number;
}

export interface ExplainAgainResult {
  summary: string;
  analogy: string;
  oneSentenceTakeaway: string;
  commonMisconception: string;
}

export interface GoDeeperResult {
  academicAnalysis: string;
  keyTerms: { term: string; definition: string }[];
  openQuestions: string[];
  scholarlyReadings: string[];
}

export interface ComparisonResult {
  synthesis: string;
  sharedPrinciples: string[];
  keyDifferences: {
    dimension: string;
    firstConcept: string;
    secondConcept: string;
  }[];
  surprisingBridge: string;
  practicalTakeaway: string;
}

export type AppView =
  | 'home'
  | 'dashboard'
  | 'explore'
  | 'linguists-corner'
  | 'library'
  | 'saved'
  | 'learning'
  | 'account'
  | 'settings';
