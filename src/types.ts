export interface Question {
  id: string;
  paperType: string; // 'GS 1' | 'GS 2' | 'GS 3' | 'GS 4' | 'Essay' | 'Optional: History' | 'Optional: Geography' | 'Optional: PSIR' | 'Optional: PubAd';
  title: string;
  wordLimit: number;
  maxMarks: number;
  topicRef: string;
}

export interface ParameterScores {
  introduction: number;     // e.g. out of 2 or 3
  contentRelevance: number; // e.g. out of 4 or 6
  structureFlow: number;    // e.g. out of 2 or 3
  diagramsSchematics: number;// e.g. out of 1 or 1.5
  conclusionWayForward: number; // e.g. out of 1 or 1.5
}

export interface EvaluationResult {
  questionId: string;
  paperType: string;
  totalScore: number;
  maxMarks: number;
  parameterScores: ParameterScores;
  strengths: string[];
  weaknesses: string[];
  suggestedKeywords: string[];
  diagramAdvice: string;
  handwritingFeedback: string;
  overallComments: string;
  mentorTip: string;
  evaluatedAt: string;
  topperSimilarityScore?: number;
  topperComparisonChecklist?: string[];
  subjectEnhancementAdvice?: string;
  evaluationMode?: string;
  conceptsExplained?: { name: string; explanation: string }[];
}

export interface MentorSession {
  id: string;
  mentorName: string;
  role: string;
  avatarUrl?: string;
  date: string;
  time: string;
  topic: string;
  isBooked: boolean;
  joinUrl?: string;
}

export interface StudyResource {
  id: string;
  category: string; // 'GS 1' | 'GS 2' | 'GS 3' | 'GS 4' | 'Essay' | 'Optionals' | 'Strategy'
  title: string;
  standardResource: string;
  howToRead: string;
  importance: 'Essential' | 'Highly Recommended' | 'Secondary';
}

export interface UserProgress {
  weeklyAnswersCount: number[];
  dates: string[];
  averageScore: number;
  totalEvaluated: number;
  optionalTracker: number; // percentage
  gsTracker: number;       // percentage
}
