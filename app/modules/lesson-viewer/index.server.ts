import { db as appDb } from "~/db";
import type { Db } from "./lib/db.server";
import {
  buildCurriculum,
  findAdjacentLessons,
  getCourseWithDetails,
  getLessonById,
  getModuleById,
  getUserById,
} from "./lib/course.server";
import {
  markLessonComplete,
  recordLessonVisit,
  recordWatchEvent,
} from "./lib/progress.server";
import {
  getCommentById,
  getLessonThread,
  renderThread,
} from "./lib/thread.server";
import { computeResult, getLessonQuiz, getQuizById } from "./lib/quiz.server";
import {
  createComment,
  deleteComment,
  editComment,
} from "~/lib/comments.server";
import { isBookmarked, toggleBookmark } from "~/lib/bookmarks.server";
import { getNote, saveNote } from "~/lib/notes.server";

type Rest<F> = F extends (db: Db, ...rest: infer R) => infer _ ? R : never;

export type { LessonQuiz, QuizResult } from "./lib/quiz.server";

/**
 * The data behind a Student's lesson page: the course outline, their
 * progress, the discussion thread and the quiz. The app uses `lessonViewer`,
 * which reads the app database; tests build their own against a test
 * database.
 */
export function createLessonViewer(db: Db) {
  return {
    getCourseWithDetails: (courseId: number) =>
      getCourseWithDetails(db, courseId),
    getLesson: (lessonId: number) => getLessonById(db, lessonId),
    getModule: (moduleId: number) => getModuleById(db, moduleId),
    getUser: (userId: number) => getUserById(db, userId),
    buildCurriculum,
    findAdjacentLessons,

    /**
     * Marks the lesson in progress and reads back the person's progress
     * through the course and the video.
     */
    recordLessonVisit: (visit: Parameters<typeof recordLessonVisit>[1]) =>
      recordLessonVisit(db, visit),
    markLessonComplete: (
      completion: Parameters<typeof markLessonComplete>[1]
    ) => markLessonComplete(db, completion),
    recordWatchEvent: (event: Parameters<typeof recordWatchEvent>[1]) =>
      recordWatchEvent(db, event),

    getComment: (commentId: number) => getCommentById(db, commentId),
    /** The lesson's discussion, with every body rendered to safe HTML. */
    getRenderedThread: async (lessonId: number) =>
      renderThread(getLessonThread(db, lessonId)),

    // The discussion's writes, the Bookmark and the Note live in app/lib and
    // are shared with other pages; the viewer binds them to its database so
    // the lesson route never imports it.
    createComment: (...args: Rest<typeof createComment>) =>
      createComment(db, ...args),
    editComment: (...args: Rest<typeof editComment>) =>
      editComment(db, ...args),
    deleteComment: (...args: Rest<typeof deleteComment>) =>
      deleteComment(db, ...args),
    isBookmarked: (...args: Rest<typeof isBookmarked>) =>
      isBookmarked(db, ...args),
    toggleBookmark: (...args: Rest<typeof toggleBookmark>) =>
      toggleBookmark(db, ...args),
    getNote: (...args: Rest<typeof getNote>) => getNote(db, ...args),
    saveNote: (...args: Rest<typeof saveNote>) => saveNote(db, ...args),

    getQuiz: (quizId: number) => getQuizById(db, quizId),
    getLessonQuiz: (lessonId: number, userId: number | null) =>
      getLessonQuiz(db, lessonId, userId),
    /** Scores the answers (questionId → optionId) and records the attempt. */
    submitQuiz: (submission: Parameters<typeof computeResult>[1]) =>
      computeResult(db, submission),
  };
}

export const lessonViewer = createLessonViewer(appDb);
