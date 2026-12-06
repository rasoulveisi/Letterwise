# Letterwise walkthrough

Open Armenian and start **Vowels: Ա, Ե, Ի**. This is the first lesson on the learning path. It runs from the bundled curriculum even if the API is unavailable.

## Where to start

- [Learn](../apps/web/src/app/pages/learn) owns the alphabet walkthrough and the order of its steps.
- [Session](../apps/web/src/app/pages/session) owns the practice quiz and builds its exercises.
- [Learning](../apps/web/src/app/learning) holds the script definitions and hint rules shared across pages.
- [Progress](../apps/web/src/app/progress) owns local progress, browser storage, and account sync.
- [Script shell](../apps/web/src/app/pages/script-shell) provides the active script and back navigation for its child pages.
- [Core auth](../apps/web/src/app/core/auth) owns Google sign-in, the Supabase session, and the HTTP auth interceptor.

## Follow one lesson

1. [app.routes.ts](../apps/web/src/app/app.routes.ts) loads the script shell and its child routes. The [curriculum path template](../apps/web/src/app/pages/curriculum-path/curriculum-path.html) shows the lesson buttons. Its [component](../apps/web/src/app/pages/curriculum-path/curriculum-path.ts) opens `/hy/lesson/hy-u1-l1`.
2. [lesson-page.ts](../apps/web/src/app/pages/lesson-runner/lesson-page.ts) starts a fresh runner for each lesson. [lesson-content.ts](../apps/web/src/app/pages/lesson-runner/lesson-content.ts) looks for the lesson in the [bundled Armenian curriculum](../libs/scripts/domain/src/lib/armenian-curriculum.ts) first. A resource asks the [API client](../apps/web/src/app/learning/curriculum-api.client.ts) only when the lesson is missing locally. An unavailable lesson shows a message and a way back.
3. [lesson-runner.html](../apps/web/src/app/pages/lesson-runner/lesson-runner.html) picks the exercise component with `@switch`. Each child displays an exercise and emits the chosen option or token ID. [lesson-runner.ts](../apps/web/src/app/pages/lesson-runner/lesson-runner.ts) keeps the answers, hearts, and XP in signals. The runner shuffles the answer choices when each exercise starts. [lesson-answer.ts](../apps/web/src/app/pages/lesson-runner/lesson-answer.ts) compares a choice or an ordered set of tokens with the expected answer.
4. The runner applies the result and advances when the learner dismisses feedback. [LessonResult](../apps/web/src/app/pages/lesson-runner/lesson-result.html) shows completion or the retry screen. On completion, the runner calls [ProgressService](../apps/web/src/app/progress/progress.service.ts), which uses the [shared completion rules](../libs/progress/domain/src/lib/lesson-progress.ts) and saves through the [repository](../apps/web/src/app/progress/progress.repository.ts) and [browser storage](../apps/web/src/app/progress/progress-storage.ts). The path reads the saved progress to mark the lesson complete and unlock the next one.
5. For signed-in users, the [web sync service](../apps/web/src/app/progress/progress-sync.service.ts) sends the saved snapshot to the [NestJS progress service](../apps/api/src/app/progress/progress.service.ts). The API merges device and account snapshots with the [shared progress rules](../libs/progress/domain/src/lib/progress-domain.ts).

Russian and Chinese use their script data for Alphabet Reference and Practice Quiz. The current [curriculum endpoint](../apps/api/src/app/curriculum/curriculum.service.ts) returns structured lessons for Armenian and an empty list for Russian and Chinese.

## Five small features to add live

1. **Show the exercise number.** Display “Question 2 of 6” using the runner's existing index and total. [lesson-runner.html](../apps/web/src/app/pages/lesson-runner/lesson-runner.html)
2. **Clear a word answer.** Add a button to return the selected tokens. The child emits a clear event and the runner resets the word inputs. [word-builder-exercise.html](../apps/web/src/app/pages/lesson-runner/word-builder-exercise/word-builder-exercise.html), [word-builder-exercise.ts](../apps/web/src/app/pages/lesson-runner/word-builder-exercise/word-builder-exercise.ts), [lesson-runner.html](../apps/web/src/app/pages/lesson-runner/lesson-runner.html), [lesson-runner.ts](../apps/web/src/app/pages/lesson-runner/lesson-runner.ts)
3. **Show how many lessons are complete in a unit.** Count completed IDs for that unit and display the count in its card. [curriculum-path.ts](../apps/web/src/app/pages/curriculum-path/curriculum-path.ts), [curriculum-path.html](../apps/web/src/app/pages/curriculum-path/curriculum-path.html)
4. **Announce the selected answer.** Add `aria-pressed` to the answer buttons so a screen reader can tell which choice is active. [letter-pair-exercise.html](../apps/web/src/app/pages/lesson-runner/letter-pair-exercise/letter-pair-exercise.html), [phonetic-select-exercise.html](../apps/web/src/app/pages/lesson-runner/phonetic-select-exercise/phonetic-select-exercise.html), [decode-cognate-exercise.html](../apps/web/src/app/pages/lesson-runner/decode-cognate-exercise/decode-cognate-exercise.html)
5. **Add another vowel question.** Add a phonetic question with a unique ID and check that it appears in the first lesson. [armenian-curriculum.ts](../libs/scripts/domain/src/lib/armenian-curriculum.ts)
