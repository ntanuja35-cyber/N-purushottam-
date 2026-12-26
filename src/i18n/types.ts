export type LanguageCode =
  | 'en'
  | 'hi'
  | 'te'
  | 'ta'
  | 'kn'
  | 'ml'
  | 'bn'
  | 'mr'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt'
  | 'ar'
  | 'zh'
  | 'ja'
  | 'ko';

export interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  bcp47: string;
  dir: 'ltr' | 'rtl';
}

export interface TranslationStrings {
  appName: string;
  nav: {
    overview: string;
    flashcards: string;
    notes: string;
    planner: string;
  };
  header: {
    startFocus: string;
    pause: string;
  };
  toolbar: {
    light: string;
    dark: string;
    resetData: string;
    confirmReset: string;
    cancel: string;
    languageLabel: string;
  };
  sections: {
    overviewTitle: string;
    overviewSubtitleSuffix: string;
    flashcardsTitle: string;
    flashcardsSubtitle: string;
    notesTitle: string;
    notesSubtitle: string;
    plannerTitle: string;
    plannerSubtitle: string;
  };
  overview: {
    deepWorkSession: string;
    selectTopicPlaceholder: string;
    focusMode: string;
    shortBreakMode: string;
    longBreakMode: string;
    sessionActive: string;
    paused: string;
    ready: string;
    subjectLabel: string;
    focusGoalLabel: string;
    focusGoalPlaceholder: string;
    startFocus: string;
    resume: string;
    pause: string;
    reset: string;
    logElapsedTime: string;
    studyQueue: string;
    tasksCompletedOf: string; // "{done} / {total}"
    minRemaining: string;
    addTaskPlaceholder: string;
    emptyQueue: string;
    focusAction: string;
    spacedRepetitionDue: string;
    cardsScheduledToday: string;
    allDecks: string;
    cardsCount: string;
    dueCount: string;
    upToDate: string;
    reviewDue: string;
    practice: string;
    weeklyStudyLog: string;
    rolling7Days: string;
    goalLabel: string;
    save: string;
    targetLabel: string;
    emptyWeeklyLog: string;
  };
  flashcards: {
    allSubjects: string;
    searchPlaceholder: string;
    newDeck: string;
    deckTitle: string;
    deckTitlePlaceholder: string;
    subject: string;
    description: string;
    descriptionPlaceholder: string;
    create: string;
    cancel: string;
    noMatchingDecks: string;
    noMatchingDecksHint: string;
    masteredOf: string; // "{m}/{t}"
    cardsBtn: string;
    reviewBtn: string;
    practiceBtn: string;
    allDecksBtn: string;
    studySessionTab: string;
    manageCardsTab: string;
    noCardsTitle: string;
    noCardsDesc: string;
    addCardsBtn: string;
    reviewCompleteTitle: string;
    reviewCompleteDesc: string;
    practiceAgainBtn: string;
    returnToDecksBtn: string;
    cardProgress: string; // "{current} / {total}"
    shortcutsHint: string;
    promptLabel: string;
    answerLabel: string;
    showHint: string;
    hintPrefix: string;
    clickToReveal: string;
    ratePrompt: string;
    showAnswer: string;
    easeLabel: string;
    ratingAgain: string;
    ratingHard: string;
    ratingGood: string;
    ratingEasy: string;
    addFlashcardTitle: string;
    frontLabel: string;
    frontPlaceholder: string;
    backLabel: string;
    backPlaceholder: string;
    optionalHintLabel: string;
    optionalHintPlaceholder: string;
    addCardToDeckBtn: string;
    noCardsInDeck: string;
    dueNow: string;
    nextInDays: string; // "{d}d"
    statusNew: string;
    statusLearning: string;
    statusMastered: string;
    allCaughtUp: string;
    minShort: string;
    dayShort: string;
    daysShort: string;
    monthShort: string;
    monthsShort: string;
  };
  notes: {
    notebooksTitle: string;
    newNote: string;
    searchPlaceholder: string;
    allSubjects: string;
    noMatchingNotes: string;
    untitledNote: string;
    selectOrCreateTitle: string;
    selectOrCreateDesc: string;
    createFirstNote: string;
    wordsLabel: string;
    savedLabel: string;
    justNow: string;
    minutesAgo: string;
    hoursAgo: string;
    cornellTab: string;
    freeformTab: string;
    exportBtn: string;
    noteTitlePlaceholder: string;
    cuesHeading: string;
    cuesPlaceholder: string;
    bodyHeading: string;
    bodyPlaceholder: string;
    summaryHeading: string;
    summaryPlaceholder: string;
  };
  planner: {
    upcomingExamsTitle: string;
    upcomingExamsSubtitle: string;
    addMilestone: string;
    examTitleLabel: string;
    examTitlePlaceholder: string;
    subjectLabel: string;
    dateLabel: string;
    topicsLabel: string;
    save: string;
    cancel: string;
    noExams: string;
    daysLeft: string;
    today: string;
    passed: string;
    hoursLoggedOf: string;
    topicsCovered: string;
    studySessionLogTitle: string;
    studySessionLogSubtitle: string;
    logOfflineSession: string;
    activityLabel: string;
    activityPlaceholder: string;
    methodLabel: string;
    minutesLabel: string;
    addLog: string;
    colDate: string;
    colSubject: string;
    colActivity: string;
    colMethod: string;
    colDuration: string;
    colAction: string;
    noSessions: string;
    minUnit: string;
    modeFocusTimer: string;
    modeFlashcardReview: string;
    modeReadingNotes: string;
    modePracticeProblems: string;
  };
  notices: {
    loggedFocus: string;
    breakComplete: string;
    sampleRestored: string;
  };
  footer: {
    savedLocally: string;
    summaryCounts: string;
  };
  seed: {
    subjects: {
      bio: string;
      math: string;
      hist: string;
      all: string;
    };
    todayLabel: string;
    tomorrowLabel: string;
    decks: {
      bioTitle: string;
      bioDesc: string;
      mathTitle: string;
      mathDesc: string;
      histTitle: string;
      histDesc: string;
    };
    cards: {
      c1Front: string;
      c1Back: string;
      c1Hint: string;
      c2Front: string;
      c2Back: string;
      c2Hint: string;
      c3Front: string;
      c3Back: string;
      c4Front: string;
      c4Back: string;
      c5Front: string;
      c5Back: string;
      c5Hint: string;
      c6Front: string;
      c6Back: string;
      c7Front: string;
      c7Back: string;
      c8Front: string;
      c8Back: string;
      c9Front: string;
      c9Back: string;
    };
    notes: {
      n1Title: string;
      n1Cues: string;
      n1Body: string;
      n1Summary: string;
      n2Title: string;
      n2Cues: string;
      n2Body: string;
      n2Summary: string;
      n3Title: string;
      n3Body: string;
      n3Summary: string;
    };
    tasks: {
      t1: string;
      t2: string;
      t3: string;
      t4: string;
    };
    exams: {
      e1: string;
      e2: string;
      e3: string;
    };
    sessions: {
      s1: string;
      s2: string;
      s3: string;
      s4: string;
      s5: string;
      s6: string;
    };
  };
}
