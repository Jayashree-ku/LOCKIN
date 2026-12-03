'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/context/AuthContext';
import { INITIAL_BRANCHES } from '@/lib/data/referenceData';
import type { OnboardingQuizState } from '@/lib/supabase/onboarding';
import {
  Compass,
  CheckCircle2,
  Calculator,
  Code2,
  Cpu,
  Atom,
  Palette,
  Leaf,
  Brain,
  FlaskConical,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  BookOpen,
  User,
  GraduationCap,
} from 'lucide-react';

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditMode = searchParams.get('edit') === 'true';

  const {
    user,
    profile,
    preferences,
    hasCompletedOnboarding,
    isLoading,
    saveOnboarding,
  } = useAuth();

  const [step, setStep] = useState(1);
  const [hydrated, setHydrated] = useState(false);

  // Step 1: Basics (Original Design Screen A questions)
  const [hasChosenBranch, setHasChosenBranch] = useState<boolean | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string>(
    INITIAL_BRANCHES[0].id
  );
  const [favouriteSubjects, setFavouriteSubjects] = useState<string[]>([]);
  const [workInterests, setWorkInterests] = useState<string[]>([]);

  // Step 2: Student Details & Academic Interests
  const [fullName, setFullName] = useState<string>('');
  const [educationLevel, setEducationLevel] = useState<string>('12th Grade');
  const [academicInterests, setAcademicInterests] = useState<string[]>([]);

  // Step 3: Learning Preferences
  const [learningPreferences, setLearningPreferences] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading || hydrated) return;

    if (hasCompletedOnboarding && !isEditMode) {
      router.replace('/dashboard');
      return;
    }

    const quizState = (preferences?.quiz_answers as OnboardingQuizState | undefined) || {};

    const metaName =
      user?.user_metadata?.full_name ||
      user?.user_metadata?.name ||
      user?.email?.split('@')[0] ||
      '';
    const profileName =
      profile?.full_name && profile.full_name !== 'Lockin Student'
        ? profile.full_name
        : '';

    setFullName(profileName || metaName);

    if (profile) {
      if (profile.education_level) {
        setEducationLevel(profile.education_level);
      }
      if (profile.selected_branch_id) {
        setSelectedBranchId(profile.selected_branch_id);
      }
    }

    if (preferences) {
      const hasProgress =
        typeof quizState.onboarding_step === 'number' ||
        (preferences.favourite_subjects?.length ?? 0) > 0 ||
        (preferences.work_interests?.length ?? 0) > 0 ||
        preferences.has_chosen_branch === true;

      if (hasProgress) {
        setHasChosenBranch(Boolean(preferences.has_chosen_branch));
      }
      if (quizState.selected_branch_id) {
        setSelectedBranchId(quizState.selected_branch_id);
      }
      if (Array.isArray(preferences.favourite_subjects)) {
        setFavouriteSubjects(preferences.favourite_subjects);
      }
      if (Array.isArray(preferences.academic_interests)) {
        setAcademicInterests(preferences.academic_interests);
      }
      if (Array.isArray(preferences.work_interests)) {
        setWorkInterests(preferences.work_interests);
      }
      if (Array.isArray(preferences.learning_preferences)) {
        setLearningPreferences(preferences.learning_preferences);
      }
      if (
        !isEditMode &&
        typeof quizState.onboarding_step === 'number' &&
        quizState.onboarding_step >= 1 &&
        quizState.onboarding_step <= 4
      ) {
        setStep(quizState.onboarding_step);
      }
    }

    setHydrated(true);
  }, [
    isLoading,
    hydrated,
    hasCompletedOnboarding,
    isEditMode,
    profile,
    preferences,
    user,
    router,
  ]);

  const subjectsList = [
    { name: 'Maths', icon: Calculator },
    { name: 'Computer Science', icon: Code2 },
    { name: 'Electronics', icon: Cpu },
    { name: 'Physics', icon: Atom },
    { name: 'Design & Creativity', icon: Palette },
    { name: 'Biology', icon: Leaf },
  ];

  const workList = [
    { name: 'Coding & Development', icon: Code2 },
    { name: 'AI & Data Science', icon: Brain },
    { name: 'Hardware & Electronics', icon: Cpu },
    { name: 'Research & Innovation', icon: FlaskConical },
  ];

  const academicInterestsList = [
    'Data Structures & Algorithms',
    'Artificial Intelligence & ML',
    'Full-Stack Web & Cloud',
    'Embedded Systems & VLSI',
    'Robotics & CAD Design',
    'Structural & Civil Systems',
    'Cybersecurity & Networks',
    'Research & Mathematics',
  ];

  const learningPrefsList = [
    'Structured 4-Year Roadmap',
    'Hands-on Portfolio Projects',
    'Video Lectures & Tutorials',
    'Official Documentation',
    'Interactive Coding Practice',
    'Internship & Placement Prep',
  ];

  const educationLevels = [
    '12th Grade',
    '1st Year B.Tech',
    '2nd Year B.Tech',
    '3rd Year B.Tech',
    '4th Year B.Tech',
    'Diploma / Gap Year',
  ];

  const toggleItem = (
    item: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const selectedBranchObj = INITIAL_BRANCHES.find(
    (b) => b.id === selectedBranchId
  );

  const persistStep = async (nextStep: number, completed: boolean, skipped = false) => {
    setSaving(true);
    setErrorMsg(null);

    const { error } = await saveOnboarding({
      fullName,
      educationLevel,
      hasChosenBranch: Boolean(hasChosenBranch),
      selectedBranchId: hasChosenBranch ? selectedBranchId : null,
      selectedBranchSlug: hasChosenBranch ? selectedBranchObj?.slug || null : null,
      favouriteSubjects,
      academicInterests,
      workInterests,
      learningPreferences,
      onboardingStep: nextStep,
      completed,
      skipped,
    });

    setSaving(false);

    if (error) {
      setErrorMsg(error.message || 'Unable to save your responses. Please try again.');
      return false;
    }

    return true;
  };

  const handleNext = async () => {
    if (saving) return;

    if (step === 1) {
      if (hasChosenBranch === null) {
        setErrorMsg('Please let us know whether you have chosen an engineering branch yet.');
        return;
      }
      const ok = await persistStep(2, false);
      if (ok) setStep(2);
      return;
    }

    if (step === 2) {
      if (!fullName.trim()) {
        setErrorMsg('Please enter your name so we can personalize your profile.');
        return;
      }
      const ok = await persistStep(3, false);
      if (ok) setStep(3);
      return;
    }

    if (step === 3) {
      const ok = await persistStep(4, false);
      if (ok) setStep(4);
      return;
    }
  };

  const handleFinish = async () => {
    if (saving) return;
    const ok = await persistStep(4, true, false);
    if (!ok) return;

    if (hasChosenBranch && selectedBranchId) {
      router.push('/dashboard');
    } else {
      router.push('/discover');
    }
    router.refresh();
  };

  const handleSkip = async () => {
    if (saving) return;
    const ok = await persistStep(step, true, true);
    if (ok) {
      router.push('/dashboard');
      router.refresh();
    }
  };

  const stepperItems = [
    { num: 1, label: 'Basics' },
    { num: 2, label: 'Interests' },
    { num: 3, label: 'Preferences' },
    { num: 4, label: 'Done' },
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0C] flex flex-col justify-between p-6 md:p-10 select-none">
      {/* Top Header */}
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between pb-6 border-b border-cream/10">
        <Link href="/dashboard" className="text-2xl font-bold tracking-tight text-cream">
          lockin<span className="text-cream/50">.</span>
        </Link>

        {/* Stepper Progress */}
        <div className="hidden sm:flex items-center gap-4 text-xs text-cream/50">
          {stepperItems.map((item, idx) => {
            const isActive = step === item.num;
            const isDone = step > item.num;
            return (
              <React.Fragment key={item.num}>
                <button
                  type="button"
                  onClick={() => {
                    if (item.num < step) setStep(item.num);
                  }}
                  className={`flex items-center gap-2 ${
                    item.num < step ? 'cursor-pointer hover:text-cream' : 'cursor-default'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                      isActive
                        ? 'bg-cream text-midnight'
                        : isDone
                          ? 'bg-emerald-400 text-midnight'
                          : 'bg-cream/10 border border-cream/20 text-cream'
                    }`}
                  >
                    {isDone ? '✓' : item.num}
                  </span>
                  <span className={isActive ? 'font-semibold text-cream' : ''}>
                    {item.label}
                  </span>
                </button>
                {idx < stepperItems.length - 1 && (
                  <div className="w-8 h-px bg-cream/20" />
                )}
              </React.Fragment>
            );
          })}
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSkip}
          className="text-xs font-semibold text-cream/70 hover:text-cream flex items-center gap-1 disabled:opacity-50"
        >
          <span>Skip for now</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="max-w-5xl mx-auto w-full py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Editorial Introduction & 3D Artwork */}
        <div className="lg:col-span-4 flex flex-col gap-6 pt-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-cream tracking-tight leading-tight">
              Let's get to know you!
            </h1>
            <p className="text-sm text-cream/60 leading-relaxed">
              Help us personalize your LOCKIN experience. Whether you're totally undecided or already enrolled, we'll map your next moves.
            </p>
          </div>

          {/* 3D Planet & Orbital Ring illustration */}
          <div className="w-full flex items-center justify-center py-6">
            <div className="relative w-48 h-48 select-none">
              <svg viewBox="0 0 200 200" fill="none" className="w-full h-full drop-shadow-xl">
                <defs>
                  <radialGradient id="onboardingPlanet" cx="40%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="#92ACDC" />
                    <stop offset="50%" stopColor="#283F83" />
                    <stop offset="90%" stopColor="#14213D" />
                    <stop offset="100%" stopColor="#0B0B0C" />
                  </radialGradient>
                </defs>
                <ellipse cx="100" cy="100" rx="90" ry="32" transform="rotate(-25 100 100)" stroke="#F4EDE0" strokeWidth="2" strokeOpacity="0.4" />
                <ellipse cx="100" cy="100" rx="90" ry="32" transform="rotate(35 100 100)" stroke="#6388CB" strokeWidth="1.5" strokeOpacity="0.5" strokeDasharray="4 6" />
                <circle cx="100" cy="100" r="42" fill="url(#onboardingPlanet)" />
                <circle cx="150" cy="65" r="8" fill="#F4EDE0" opacity="0.9" />
              </svg>
            </div>
          </div>
        </div>

        {/* Right Side: Cream Container Questionnaire */}
        <div className="lg:col-span-8 cream-container p-6 sm:p-8 md:p-10 shadow-2xl flex flex-col gap-8">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-600/30 text-red-900 text-xs leading-relaxed">
              {errorMsg}
            </div>
          )}

          {step === 1 && (
            <>
              {/* Question 1: Branch Choice */}
              <div className="flex flex-col gap-3">
                <div className="flex flex-col">
                  <h2 className="text-base sm:text-lg font-bold text-midnight tracking-tight">
                    1. Have you chosen your engineering branch?
                  </h2>
                  <p className="text-xs text-midnight/60">
                    It's okay if you're still figuring it out!
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setHasChosenBranch(false)}
                    className={`p-5 rounded-2xl border flex flex-col items-center justify-center text-center gap-2.5 transition-all relative ${
                      hasChosenBranch === false
                        ? 'border-midnight bg-white shadow-md ring-2 ring-midnight/10'
                        : 'border-midnight/15 bg-white/40 hover:bg-white/70'
                    }`}
                  >
                    {hasChosenBranch === false && (
                      <div className="absolute top-3 right-3 text-midnight">
                        <CheckCircle2 className="w-4 h-4 fill-midnight text-cream" />
                      </div>
                    )}
                    <div className="w-10 h-10 rounded-full bg-midnight/5 flex items-center justify-center text-midnight">
                      <Compass className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-midnight">Not yet,</span>
                      <span className="text-[11px] text-midnight/70 font-medium">I'm exploring</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHasChosenBranch(true)}
                    className={`p-5 rounded-2xl border flex flex-col items-center justify-center text-center gap-2.5 transition-all relative ${
                      hasChosenBranch === true
                        ? 'border-midnight bg-white shadow-md ring-2 ring-midnight/10'
                        : 'border-midnight/15 bg-white/40 hover:bg-white/70'
                    }`}
                  >
                    {hasChosenBranch === true && (
                      <div className="absolute top-3 right-3 text-midnight">
                        <CheckCircle2 className="w-4 h-4 fill-midnight text-cream" />
                      </div>
                    )}
                    <div className="w-10 h-10 rounded-full bg-midnight/5 flex items-center justify-center text-midnight">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-midnight">Yes,</span>
                      <span className="text-[11px] text-midnight/70 font-medium">I have a branch</span>
                    </div>
                  </button>
                </div>

                {hasChosenBranch && (
                  <div className="mt-2 p-3.5 rounded-xl bg-midnight/5 border border-midnight/10 flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-midnight/80">
                      Select your current or intended engineering branch:
                    </label>
                    <select
                      value={selectedBranchId}
                      onChange={(e) => setSelectedBranchId(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-midnight/20 bg-white text-xs text-midnight font-medium focus:outline-none"
                    >
                      {INITIAL_BRANCHES.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.short_name})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Question 2: Enjoyed Subjects */}
              <div className="flex flex-col gap-3">
                <div className="flex flex-col">
                  <h2 className="text-base sm:text-lg font-bold text-midnight tracking-tight">
                    2. What subjects do you enjoy?
                  </h2>
                  <p className="text-xs text-midnight/60">
                    Select all that apply.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                  {subjectsList.map((sub) => {
                    const Icon = sub.icon;
                    const isSelected = favouriteSubjects.includes(sub.name);
                    return (
                      <button
                        key={sub.name}
                        type="button"
                        onClick={() => toggleItem(sub.name, setFavouriteSubjects)}
                        className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all ${
                          isSelected
                            ? 'border-midnight bg-white text-midnight font-semibold shadow-sm ring-1 ring-midnight/15'
                            : 'border-midnight/15 bg-white/40 text-midnight/70 hover:bg-white/70'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-midnight shrink-0" />
                        <span className="text-xs text-left">{sub.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Question 3: Work Interests */}
              <div className="flex flex-col gap-3">
                <div className="flex flex-col">
                  <h2 className="text-base sm:text-lg font-bold text-midnight tracking-tight">
                    3. What kind of work interests you?
                  </h2>
                  <p className="text-xs text-midnight/60">
                    Choose what excites you the most.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {workList.map((work) => {
                    const Icon = work.icon;
                    const isSelected = workInterests.includes(work.name);
                    return (
                      <button
                        key={work.name}
                        type="button"
                        onClick={() => toggleItem(work.name, setWorkInterests)}
                        className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center gap-2 transition-all ${
                          isSelected
                            ? 'border-midnight bg-white text-midnight font-semibold shadow-sm ring-1 ring-midnight/15'
                            : 'border-midnight/15 bg-white/40 text-midnight/70 hover:bg-white/70'
                        }`}
                      >
                        <Icon className="w-5 h-5 text-midnight" />
                        <span className="text-[11px] leading-tight">{work.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col gap-4">
                <div className="flex flex-col">
                  <h2 className="text-base sm:text-lg font-bold text-midnight tracking-tight">
                    Tell us about your academic background
                  </h2>
                  <p className="text-xs text-midnight/60">
                    This helps tailor your 4-year roadmap starting from your current year.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-midnight flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      <span>Your Name</span>
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="p-3 rounded-xl border border-midnight/15 bg-white/70 focus:bg-white text-xs text-midnight font-medium focus:outline-none focus:ring-2 focus:ring-midnight/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-midnight flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>Current Education Level</span>
                    </label>
                    <select
                      value={educationLevel}
                      onChange={(e) => setEducationLevel(e.target.value)}
                      className="p-3 rounded-xl border border-midnight/15 bg-white/70 focus:bg-white text-xs text-midnight font-medium focus:outline-none focus:ring-2 focus:ring-midnight/20"
                    >
                      {educationLevels.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-col">
                  <h2 className="text-base sm:text-lg font-bold text-midnight tracking-tight">
                    4. What academic topics interest you?
                  </h2>
                  <p className="text-xs text-midnight/60">
                    Select any engineering areas you'd like to explore or go deeper into.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {academicInterestsList.map((topic) => {
                    const isSelected = academicInterests.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleItem(topic, setAcademicInterests)}
                        className={`p-3 rounded-xl border flex items-center justify-between transition-all text-left ${
                          isSelected
                            ? 'border-midnight bg-white text-midnight font-semibold shadow-sm ring-1 ring-midnight/15'
                            : 'border-midnight/15 bg-white/40 text-midnight/70 hover:bg-white/70'
                        }`}
                      >
                        <span className="text-xs">{topic}</span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-midnight shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col">
                <h2 className="text-base sm:text-lg font-bold text-midnight tracking-tight">
                  5. How do you prefer to learn?
                </h2>
                <p className="text-xs text-midnight/60">
                  We'll highlight resources in the LOCKIN Learn Hub that match your style.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {learningPrefsList.map((pref) => {
                  const isSelected = learningPreferences.includes(pref);
                  return (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => toggleItem(pref, setLearningPreferences)}
                      className={`p-4 rounded-xl border flex items-center justify-between transition-all text-left ${
                        isSelected
                          ? 'border-midnight bg-white text-midnight font-semibold shadow-sm ring-1 ring-midnight/15'
                          : 'border-midnight/15 bg-white/40 text-midnight/70 hover:bg-white/70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <BookOpen className="w-4 h-4 text-midnight shrink-0" />
                        <span className="text-xs">{pref}</span>
                      </div>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-midnight shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-extrabold text-midnight tracking-tight">
                  You're ready to lock in, {fullName || 'Student'}!
                </h2>
                <p className="text-xs text-midnight/60">
                  Review your personalization summary below before launching your workspace.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-white/70 border border-midnight/15 flex flex-col gap-3 text-xs text-midnight">
                <div className="flex justify-between gap-4 border-b border-midnight/10 pb-2">
                  <span className="text-midnight/60">Education Level</span>
                  <span className="font-semibold">{educationLevel}</span>
                </div>
                <div className="flex justify-between gap-4 border-b border-midnight/10 pb-2">
                  <span className="text-midnight/60">Branch Status</span>
                  <span className="font-semibold text-right">
                    {hasChosenBranch
                      ? selectedBranchObj?.name || 'Selected Branch'
                      : 'Exploring Branches'}
                  </span>
                </div>
                <div className="flex justify-between gap-4 border-b border-midnight/10 pb-2">
                  <span className="text-midnight/60">Enjoyed Subjects</span>
                  <span className="font-semibold text-right">
                    {favouriteSubjects.length > 0 ? favouriteSubjects.join(', ') : 'None selected'}
                  </span>
                </div>
                <div className="flex justify-between gap-4 border-b border-midnight/10 pb-2">
                  <span className="text-midnight/60">Work Interests</span>
                  <span className="font-semibold text-right">
                    {workInterests.length > 0 ? workInterests.join(', ') : 'None selected'}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-midnight/60">Learning Style</span>
                  <span className="font-semibold text-right">
                    {learningPreferences.length > 0
                      ? learningPreferences.join(', ')
                      : 'Balanced'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="pt-4 border-t border-midnight/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {step > 1 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setErrorMsg(null);
                    setStep((s) => Math.max(1, s - 1));
                  }}
                  className="px-4 py-2.5 rounded-full border border-midnight/20 text-midnight hover:bg-white text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}
              <div className="flex items-center gap-1.5 text-xs text-midnight/50">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Step {step} of 4</span>
              </div>
            </div>

            {step < 4 ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleNext}
                className="px-8 py-3.5 rounded-full bg-midnight text-cream hover:bg-black font-semibold text-xs transition-all shadow-md flex items-center gap-2 group disabled:opacity-60"
              >
                <span>{saving ? 'Saving...' : 'Next'}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="px-8 py-3.5 rounded-full bg-midnight text-cream hover:bg-black font-semibold text-xs transition-all shadow-md flex items-center gap-2 group disabled:opacity-60"
              >
                <span>
                  {saving
                    ? 'Saving...'
                    : hasChosenBranch
                      ? 'Unlock My Roadmap'
                      : 'Discover My Branches'}
                </span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Page Footer Note */}
      <div className="max-w-5xl mx-auto w-full pt-6 text-center text-[10px] tracking-widest uppercase text-cream/40 font-mono">
        LOCKIN. — STOP GUESSING. START LOCKING IN.
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0B0B0C]" />}>
      <OnboardingContent />
    </Suspense>
  );
}
