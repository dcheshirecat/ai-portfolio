// Sample learner for the portfolio demo: partway through the course, with an egg two right answers from hatching.
(() => {
  const KEY = 'tigrinya_v5'; if (localStorage.getItem(KEY)) return;
  const n = new Date(), t = Math.floor((n.getTime() - n.getTimezoneOffset() * 6e4) / 864e5);
  localStorage.setItem(KEY, JSON.stringify({ xp: 1310, cor: 96, tot: 118, streak: 2, best: 9, matches: 2, hunts: 1, perfectQuiz: 1, visited: [], wl: ["A:first", "A:str5", "A:str10", "A:c50", "A:c100", "A:fidel5", "A:fidel22", "A:write5", "A:acc80", "A:gram5", "A:gram10", "A:allcat", "A:lv5", "A:lv10", "A:tts10", "A:adopt", "A:shop1"].concat(Array.from({ length: 34 }, (_, i) => 'sample:' + i)), cw: { greetings: 10, numbers: 10, family: 6 }, coins: 185, collection: [], packsOpened: 0, fidelLearned: 0, fidelSeen: [], writeSessions: 0, rqCorrect: 0, sbCorrect: 0, ttsCount: 0, bestAccuracy: 90,
    onboarded: true, srs: {}, newPerDay: 8, goal: 20, daily: { d: t, n: 11, newN: 4 }, dayStreak: 6, lastDay: t, since: t - 12, hist: { [t - 6]: 14, [t - 5]: 22, [t - 4]: 20, [t - 3]: 9, [t - 2]: 24, [t - 1]: 20, [t]: 11 },
    path: { u01: [1, 1, 1, 1, 1], u02: [1, 1, 1, 1], u03: [1, 1] }, owned: {}, cardsTraded: true,
    pet: { species: 'elephant', name: 'Harmaz', xp0: 1184, food: 80, joy: 80, tick: t, lastStage: 'egg', acc: [], played: {} } }));
})();
