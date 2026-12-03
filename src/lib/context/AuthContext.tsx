'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Provider } from '@supabase/supabase-js';
import {
  createClient,
  isSupabaseConfigured,
  getSupabaseUrl,
  getSupabaseAnonKey,
} from '../supabase/client';
import {
  isOnboardingCompleted,
  getEducationYear,
  type OnboardingQuizState,
} from '../supabase/onboarding';
import { StudentProfile, StudentPreferences } from '../types';

export interface SaveOnboardingPayload {
  fullName?: string;
  educationLevel?: string;
  hasChosenBranch: boolean;
  selectedBranchId?: string | null;
  selectedBranchSlug?: string | null;
  favouriteSubjects: string[];
  academicInterests: string[];
  workInterests: string[];
  learningPreferences: string[];
  onboardingStep: number;
  completed: boolean;
  skipped?: boolean;
}

interface AuthContextType {
  user: any | null;
  profile: StudentProfile | null;
  preferences: StudentPreferences | null;
  hasCompletedOnboarding: boolean;
  isLoading: boolean;
  isConfigured: boolean;
  savedBranchIds: string[];
  completedMilestoneIds: string[];
  savedResourceIds: string[];
  signIn: (
    email: string,
    pass: string
  ) => Promise<{ data?: any; error: any | null; onboardingCompleted?: boolean }>;
  signUp: (
    email: string,
    pass: string,
    fullName: string
  ) => Promise<{ data?: any; error: any | null }>;
  signInWithGoogle: (nextPath?: string) => Promise<{ data?: any; error: any | null }>;
  signInWithOAuthProvider: (
    provider: Provider,
    nextPath?: string
  ) => Promise<{ data?: any; error: any | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: any | null }>;
  toggleSaveBranch: (branchId: string) => Promise<void>;
  toggleCompleteMilestone: (milestoneId: string) => Promise<void>;
  toggleSaveResource: (resourceId: string) => Promise<void>;
  updateBranchSelection: (branchId: string) => Promise<{ error: any | null }>;
  updatePreferences: (prefs: Partial<StudentPreferences>) => Promise<{ error: any | null }>;
  updateProfile: (updates: Partial<StudentProfile>) => Promise<{ error: any | null }>;
  saveOnboarding: (payload: SaveOnboardingPayload) => Promise<{ error: any | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const NOT_CONFIGURED_ERROR = {
  message:
    'Supabase is not configured. Please verify NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) in your environment variables.',
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [preferences, setPreferences] = useState<StudentPreferences | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isConfigured, setIsConfigured] = useState<boolean>(() => isSupabaseConfigured());

  // Student-scoped state from Supabase
  const [savedBranchIds, setSavedBranchIds] = useState<string[]>([]);
  const [completedMilestoneIds, setCompletedMilestoneIds] = useState<string[]>([]);
  const [savedResourceIds, setSavedResourceIds] = useState<string[]>([]);

  const clearAuthState = () => {
    setUser(null);
    setProfile(null);
    setPreferences(null);
    setSavedBranchIds([]);
    setCompletedMilestoneIds([]);
    setSavedResourceIds([]);
  };

  const ensureAndFetchProfile = async (
    authUser: any,
    supabase: any
  ): Promise<{ onboardingCompleted: boolean }> => {
    const userId = authUser.id;
    let onboardingCompleted = false;

    try {
      let { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (!profileData && !profileError) {
        const defaultName =
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          authUser.email?.split('@')[0] ||
          'Lockin Student';

        const defaultAvatar =
          authUser.user_metadata?.avatar_url ||
          authUser.user_metadata?.picture ||
          '';

        const { data: createdProfile, error: insertError } = await supabase
          .from('profiles')
          .upsert(
            {
              id: userId,
              full_name: defaultName,
              avatar_url: defaultAvatar,
              education_level: '12th Grade',
              current_year: 1,
            },
            { onConflict: 'id' }
          )
          .select('*')
          .single();

        if (createdProfile && !insertError) {
          profileData = createdProfile;
        }
      } else if (profileData && profileData.full_name === 'Lockin Student') {
        const metaName =
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          authUser.email?.split('@')[0];
        if (metaName) {
          const { data: updatedProfile } = await supabase
            .from('profiles')
            .update({ full_name: metaName })
            .eq('id', userId)
            .select('*')
            .single();
          if (updatedProfile) profileData = updatedProfile;
        }
      }

      let { data: prefData, error: prefError } = await supabase
        .from('student_preferences')
        .select('*')
        .eq('student_id', userId)
        .maybeSingle();

      if (!prefData && !prefError) {
        const { data: createdPref, error: prefInsertErr } = await supabase
          .from('student_preferences')
          .upsert(
            {
              student_id: userId,
              has_chosen_branch: false,
              favourite_subjects: [],
              academic_interests: [],
              work_interests: [],
              learning_preferences: [],
              quiz_answers: {},
            },
            { onConflict: 'student_id' }
          )
          .select('*')
          .single();

        if (createdPref && !prefInsertErr) {
          prefData = createdPref;
        }
      }

      if (prefData) {
        setPreferences(prefData);
        onboardingCompleted = isOnboardingCompleted(prefData);
      }

      // Apply fallback branch selection stored in quiz_answers if branches FK was not yet seeded
      if (profileData) {
        const quizBranchId = (prefData?.quiz_answers as OnboardingQuizState | undefined)
          ?.selected_branch_id;
        if (!profileData.selected_branch_id && quizBranchId) {
          profileData = { ...profileData, selected_branch_id: quizBranchId };
        }
        setProfile(profileData);
      }

      const [branchesRes, progressRes, resourcesRes] = await Promise.all([
        supabase.from('saved_branches').select('branch_id').eq('student_id', userId),
        supabase
          .from('student_progress')
          .select('milestone_id')
          .eq('student_id', userId)
          .eq('is_completed', true),
        supabase.from('saved_resources').select('resource_id').eq('student_id', userId),
      ]);

      if (branchesRes.data) {
        setSavedBranchIds(branchesRes.data.map((b: any) => b.branch_id));
      }
      if (progressRes.data) {
        setCompletedMilestoneIds(progressRes.data.map((p: any) => p.milestone_id));
      }
      if (resourcesRes.data) {
        setSavedResourceIds(resourcesRes.data.map((r: any) => r.resource_id));
      }
    } catch (err) {
      console.error('Error fetching student profile:', err);
    } finally {
      setIsLoading(false);
    }

    return { onboardingCompleted };
  };

  useEffect(() => {
    const configured = isSupabaseConfigured();
    setIsConfigured(configured);

    if (!configured) {
      clearAuthState();
      setIsLoading(false);
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      clearAuthState();
      setIsLoading(false);
      return;
    }

    supabase.auth.getUser().then(({ data: { user: activeUser }, error }) => {
      if (activeUser && !error) {
        setUser(activeUser);
        ensureAndFetchProfile(activeUser, supabase);
      } else {
        clearAuthState();
        setIsLoading(false);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
        ensureAndFetchProfile(session.user, supabase);
      } else {
        clearAuthState();
        setIsLoading(false);
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, pass: string) => {
    const supabase = createClient();
    if (!supabase) {
      return { data: null, error: NOT_CONFIGURED_ERROR, onboardingCompleted: false };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: pass,
    });

    if (error || !data?.user) {
      return { data, error, onboardingCompleted: false };
    }

    setUser(data.user);
    const { onboardingCompleted } = await ensureAndFetchProfile(data.user, supabase);
    return { data, error: null, onboardingCompleted };
  };

  const signUp = async (email: string, pass: string, fullName: string) => {
    const supabase = createClient();
    if (!supabase) {
      return { data: null, error: NOT_CONFIGURED_ERROR };
    }

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: pass,
      options: {
        data: {
          full_name: fullName.trim(),
        },
        emailRedirectTo: origin ? `${origin}/auth/callback` : undefined,
      },
    });

    if (!error && data?.user && data?.session) {
      setUser(data.user);
      await ensureAndFetchProfile(data.user, supabase);
    }

    return { data, error };
  };

  const signInWithOAuthProvider = async (provider: Provider, nextPath?: string) => {
    const supabase = createClient();
    if (!supabase) {
      return { data: null, error: NOT_CONFIGURED_ERROR };
    }

    // Verify provider is enabled in Supabase Auth before redirecting away from the login UI
    try {
      const settingsRes = await fetch(`${getSupabaseUrl()}/auth/v1/settings`, {
        headers: { apikey: getSupabaseAnonKey() },
      });
      if (settingsRes.ok) {
        const settingsJson = await settingsRes.json();
        if (settingsJson?.external && settingsJson.external[provider] === false) {
          const providerLabel = provider.charAt(0).toUpperCase() + provider.slice(1);
          return {
            data: null,
            error: {
              message: `${providerLabel} authentication is not enabled yet in your Supabase project. Enable it under Authentication → Providers → ${providerLabel}.`,
            },
          };
        }
      }
    } catch {
      // Proceed to standard OAuth call if settings check is unavailable
    }

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const safeNext =
      nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')
        ? nextPath
        : '';
    const callbackUrl = safeNext
      ? `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`
      : `${origin}/auth/callback`;

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: callbackUrl,
        queryParams:
          provider === 'google'
            ? {
                access_type: 'offline',
                prompt: 'select_account',
              }
            : undefined,
      },
    });

    return { data, error };
  };

  const signInWithGoogle = async (nextPath?: string) => {
    return signInWithOAuthProvider('google', nextPath);
  };

  const signOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    clearAuthState();
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  };

  const resetPassword = async (email: string) => {
    const supabase = createClient();
    if (!supabase) {
      return { error: NOT_CONFIGURED_ERROR };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/profile`,
    });
    return { error };
  };

  const toggleSaveBranch = async (branchId: string) => {
    const supabase = createClient();
    if (!supabase || !user) return;

    const exists = savedBranchIds.includes(branchId);
    setSavedBranchIds((prev) =>
      exists ? prev.filter((id) => id !== branchId) : [...prev, branchId]
    );

    if (exists) {
      await supabase
        .from('saved_branches')
        .delete()
        .match({ student_id: user.id, branch_id: branchId });
    } else {
      await supabase
        .from('saved_branches')
        .insert({ student_id: user.id, branch_id: branchId });
    }
  };

  const toggleCompleteMilestone = async (milestoneId: string) => {
    const supabase = createClient();
    if (!supabase || !user) return;

    const exists = completedMilestoneIds.includes(milestoneId);
    setCompletedMilestoneIds((prev) =>
      exists ? prev.filter((id) => id !== milestoneId) : [...prev, milestoneId]
    );

    if (exists) {
      await supabase
        .from('student_progress')
        .delete()
        .match({ student_id: user.id, milestone_id: milestoneId });
    } else {
      await supabase.from('student_progress').upsert(
        {
          student_id: user.id,
          milestone_id: milestoneId,
          is_completed: true,
          completed_at: new Date().toISOString(),
        },
        { onConflict: 'student_id,milestone_id' }
      );
    }
  };

  const toggleSaveResource = async (resourceId: string) => {
    const supabase = createClient();
    if (!supabase || !user) return;

    const exists = savedResourceIds.includes(resourceId);
    setSavedResourceIds((prev) =>
      exists ? prev.filter((id) => id !== resourceId) : [...prev, resourceId]
    );

    if (exists) {
      await supabase
        .from('saved_resources')
        .delete()
        .match({ student_id: user.id, resource_id: resourceId });
    } else {
      await supabase
        .from('saved_resources')
        .insert({ student_id: user.id, resource_id: resourceId });
    }
  };

  const updateBranchSelection = async (branchId: string) => {
    const supabase = createClient();
    if (!supabase || !user) {
      return { error: NOT_CONFIGURED_ERROR };
    }

    if (profile) {
      setProfile({ ...profile, selected_branch_id: branchId });
    }

    // Store in quiz_answers as resilient backup
    const existingQuiz = (preferences?.quiz_answers as OnboardingQuizState | undefined) || {};
    await supabase
      .from('student_preferences')
      .upsert(
        {
          student_id: user.id,
          has_chosen_branch: true,
          quiz_answers: {
            ...existingQuiz,
            selected_branch_id: branchId,
          },
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'student_id' }
      );

    // Check if branch exists in public.branches to satisfy FK constraint safely
    const { data: branchExists } = await supabase
      .from('branches')
      .select('id')
      .eq('id', branchId)
      .maybeSingle();

    if (branchExists) {
      const { error } = await supabase
        .from('profiles')
        .update({ selected_branch_id: branchId, updated_at: new Date().toISOString() })
        .eq('id', user.id);
      return { error };
    }

    return { error: null };
  };

  const updatePreferences = async (newPrefs: Partial<StudentPreferences>) => {
    const supabase = createClient();
    if (!supabase || !user) {
      return { error: NOT_CONFIGURED_ERROR };
    }

    const payload = {
      student_id: user.id,
      has_chosen_branch: newPrefs.has_chosen_branch ?? preferences?.has_chosen_branch ?? false,
      favourite_subjects: newPrefs.favourite_subjects ?? preferences?.favourite_subjects ?? [],
      academic_interests: newPrefs.academic_interests ?? preferences?.academic_interests ?? [],
      work_interests: newPrefs.work_interests ?? preferences?.work_interests ?? [],
      learning_preferences: newPrefs.learning_preferences ?? preferences?.learning_preferences ?? [],
      quiz_answers: {
        ...((preferences?.quiz_answers as Record<string, any>) || {}),
        ...((newPrefs.quiz_answers as Record<string, any>) || {}),
      },
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('student_preferences')
      .upsert(payload, { onConflict: 'student_id' })
      .select('*')
      .single();

    if (data && !error) {
      setPreferences(data);
    }

    return { error };
  };

  const updateProfile = async (updates: Partial<StudentProfile>) => {
    const supabase = createClient();
    if (!supabase || !user) {
      return { error: NOT_CONFIGURED_ERROR };
    }

    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          full_name:
            updates.full_name ??
            profile?.full_name ??
            user.user_metadata?.full_name ??
            user.email?.split('@')[0] ??
            'Lockin Student',
          education_level: updates.education_level ?? profile?.education_level ?? '12th Grade',
          current_year: updates.current_year ?? profile?.current_year ?? 1,
          bio: updates.bio ?? profile?.bio ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (data && !error) {
      setProfile((prev) => ({
        ...data,
        selected_branch_id: data.selected_branch_id ?? prev?.selected_branch_id,
      }));
    }

    return { error };
  };

  const saveOnboarding = async (payload: SaveOnboardingPayload) => {
    const supabase = createClient();
    if (!supabase || !user) {
      return { error: NOT_CONFIGURED_ERROR };
    }

    const resolvedName =
      payload.fullName?.trim() ||
      profile?.full_name ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'Lockin Student';

    const resolvedEducation = payload.educationLevel || profile?.education_level || '12th Grade';
    const resolvedYear = getEducationYear(resolvedEducation);

    // Determine whether selected_branch_id can be persisted to profiles.selected_branch_id FK
    let dbBranchId: string | null = null;
    if (payload.hasChosenBranch && payload.selectedBranchId) {
      const { data: branchRow } = await supabase
        .from('branches')
        .select('id')
        .eq('id', payload.selectedBranchId)
        .maybeSingle();
      if (branchRow) {
        dbBranchId = payload.selectedBranchId;
      }
    }

    const profileUpsert: Record<string, any> = {
      id: user.id,
      full_name: resolvedName,
      avatar_url:
        profile?.avatar_url ||
        user.user_metadata?.avatar_url ||
        user.user_metadata?.picture ||
        '',
      education_level: resolvedEducation,
      current_year: resolvedYear,
      updated_at: new Date().toISOString(),
    };

    if (payload.hasChosenBranch) {
      if (dbBranchId) {
        profileUpsert.selected_branch_id = dbBranchId;
      }
    } else {
      profileUpsert.selected_branch_id = null;
    }

    const { data: savedProfile, error: profileErr } = await supabase
      .from('profiles')
      .upsert(profileUpsert, { onConflict: 'id' })
      .select('*')
      .single();

    if (profileErr) {
      return { error: profileErr };
    }

    const existingQuiz = (preferences?.quiz_answers as OnboardingQuizState | undefined) || {};
    const updatedQuizAnswers: OnboardingQuizState = {
      ...existingQuiz,
      onboarding_step: payload.onboardingStep,
      onboarding_completed: payload.completed,
      onboarding_skipped: payload.skipped ?? false,
      selected_branch_id: payload.hasChosenBranch ? payload.selectedBranchId || null : null,
      selected_branch_slug: payload.hasChosenBranch ? payload.selectedBranchSlug || null : null,
    };

    if (payload.completed) {
      updatedQuizAnswers.onboarding_completed_at = new Date().toISOString();
    }

    const { data: savedPref, error: prefErr } = await supabase
      .from('student_preferences')
      .upsert(
        {
          student_id: user.id,
          has_chosen_branch: payload.hasChosenBranch,
          favourite_subjects: payload.favouriteSubjects,
          academic_interests: payload.academicInterests,
          work_interests: payload.workInterests,
          learning_preferences: payload.learningPreferences,
          quiz_answers: updatedQuizAnswers,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'student_id' }
      )
      .select('*')
      .single();

    if (prefErr) {
      return { error: prefErr };
    }

    if (savedPref) {
      setPreferences(savedPref);
    }

    if (savedProfile) {
      setProfile({
        ...savedProfile,
        selected_branch_id:
          savedProfile.selected_branch_id ??
          (payload.hasChosenBranch ? payload.selectedBranchId || undefined : undefined),
      });
    }

    return { error: null };
  };

  const hasCompletedOnboarding = isOnboardingCompleted(preferences);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        preferences,
        hasCompletedOnboarding,
        isLoading,
        isConfigured,
        savedBranchIds,
        completedMilestoneIds,
        savedResourceIds,
        signIn,
        signUp,
        signInWithGoogle,
        signInWithOAuthProvider,
        signOut,
        resetPassword,
        toggleSaveBranch,
        toggleCompleteMilestone,
        toggleSaveResource,
        updateBranchSelection,
        updatePreferences,
        updateProfile,
        saveOnboarding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
