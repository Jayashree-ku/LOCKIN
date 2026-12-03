import type { StudentPreferences } from '../types';

export interface OnboardingQuizState {
  onboarding_step?: number;
  onboarding_completed?: boolean;
  onboarding_completed_at?: string;
  onboarding_skipped?: boolean;
  selected_branch_id?: string | null;
  selected_branch_slug?: string | null;
  [key: string]: any;
}

/**
 * Determines whether a student has completed (or intentionally skipped) the onboarding questionnaire.
 */
export const isOnboardingCompleted = (
  preferences: Pick<StudentPreferences, 'quiz_answers' | 'favourite_subjects' | 'work_interests'> | null | undefined
): boolean => {
  if (!preferences) return false;

  const quizAnswers = (preferences.quiz_answers as OnboardingQuizState | undefined) || {};

  if (quizAnswers.onboarding_completed === true) {
    return true;
  }

  if (quizAnswers.onboarding_completed === false) {
    return false;
  }

  // Backward compatibility for accounts created before explicit onboarding_completed flag
  const hasSubjects =
    Array.isArray(preferences.favourite_subjects) && preferences.favourite_subjects.length > 0;
  const hasWorkInterests =
    Array.isArray(preferences.work_interests) && preferences.work_interests.length > 0;

  return hasSubjects && hasWorkInterests;
};

/**
 * Extracts the numeric study year (1-4) from an education level string.
 */
export const getEducationYear = (educationLevel: string): number => {
  if (educationLevel.includes('4th')) return 4;
  if (educationLevel.includes('3rd')) return 3;
  if (educationLevel.includes('2nd')) return 2;
  return 1;
};
