import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import type { Notifications } from "~/lib/notifications.server";
import { createLessonViewer } from "../index.server";

/**
 * A course with two modules: "Basics" (lessons 1 and 2) and "Advanced"
 * (lesson 3). Lesson 1 has a ten-minute video. Course content belongs to the
 * instructor screens, not this module, so it is inserted directly.
 */
export function setUpCourse() {
  const db: TestDb = createTestDb();
  const base = seedBaseData(db);

  const addModule = (title: string, position: number) =>
    db
      .insert(schema.modules)
      .values({ courseId: base.course.id, title, position })
      .returning()
      .get();

  const addLesson = (
    moduleId: number,
    values: { title: string; position: number; videoUrl?: string }
  ) =>
    db
      .insert(schema.lessons)
      .values({ moduleId, durationMinutes: 10, ...values })
      .returning()
      .get();

  // Inserted out of order to show the outline follows position, not id.
  const advanced = addModule("Advanced", 2);
  const basics = addModule("Basics", 1);
  const lesson3 = addLesson(advanced.id, { title: "Generics", position: 1 });
  const lesson2 = addLesson(basics.id, { title: "Types", position: 2 });
  const lesson1 = addLesson(basics.id, {
    title: "Setup",
    position: 1,
    videoUrl: "https://www.youtube.com/watch?v=abc",
  });

  return {
    db,
    base,
    viewer: createLessonViewer(db),
    modules: { basics, advanced },
    lessons: [lesson1, lesson2, lesson3] as const,
  };
}

export type CourseFixture = ReturnType<typeof setUpCourse>;

export function addStudent(db: TestDb, name: string) {
  return db
    .insert(schema.users)
    .values({
      name,
      email: `${name.toLowerCase()}@example.com`,
      role: schema.UserRole.Student,
    })
    .returning()
    .get();
}

export function watch(
  viewer: CourseFixture["viewer"],
  event: {
    userId: number;
    lessonId: number;
    positionSeconds: number;
    createdAt?: string;
  }
) {
  const { createdAt = "2026-11-01T09:00:00.000Z", ...values } = event;
  viewer.recordWatchEvent({
    ...values,
    eventType: "progress",
    at: new Date(createdAt),
  });
}

/** Notifications that go nowhere: the thread does not read them. */
const silentNotifications = {
  send: async () => {},
  feedCredentials: async () => null,
  identifyUser: async () => {},
  getPreferences: async () => null,
  mergePreferences: async () => {},
  archiveForComment: async () => {},
} satisfies Notifications;

type Viewer = CourseFixture["viewer"];

/** Posts a Discussion Question, or a Discussion Reply when `parentId` is set. */
export async function postComment(
  viewer: Viewer,
  values: {
    lessonId: number;
    userId: number;
    body: string;
    parentId?: number;
    createdAt: string;
  }
) {
  const posted = await viewer.createComment(
    values.userId,
    values.lessonId,
    values.parentId ?? null,
    values.body,
    new Date(values.createdAt),
    silentNotifications
  );
  if (!posted.ok) throw new Error(posted.error);
  return posted.comment;
}

/** Deletes the author's own comment. */
export async function removeComment(
  viewer: Viewer,
  comment: { id: number; userId: number },
  deletedAt: string
) {
  const deleted = await viewer.deleteComment(
    comment.id,
    comment.userId,
    false,
    new Date(deletedAt),
    silentNotifications
  );
  if (!deleted.ok) throw new Error(deleted.error);
}

/** A quiz on `lessonId` with no questions yet, passing at 50%. */
export function addEmptyQuiz(db: TestDb, lessonId: number) {
  return db
    .insert(schema.quizzes)
    .values({ lessonId, title: "Check yourself", passingScore: 0.5 })
    .returning()
    .get();
}

/**
 * A two-question quiz on `lessonId`: a multiple-choice question whose second
 * option is right, and a true/false question whose first option is right.
 */
export function addQuiz(db: TestDb, lessonId: number) {
  const quiz = addEmptyQuiz(db, lessonId);

  const addQuestion = (
    questionType: schema.QuestionType,
    position: number,
    options: Array<[string, boolean]>
  ) => {
    const question = db
      .insert(schema.quizQuestions)
      .values({
        quizId: quiz.id,
        questionText: `Question ${position}`,
        questionType,
        position,
      })
      .returning()
      .get();
    const ids = options.map(
      ([optionText, isCorrect]) =>
        db
          .insert(schema.quizOptions)
          .values({ questionId: question.id, optionText, isCorrect })
          .returning()
          .get().id
    );
    return { id: question.id, optionIds: ids };
  };

  // Inserted out of order to show questions follow position.
  const trueFalse = addQuestion(schema.QuestionType.TrueFalse, 2, [
    ["True", true],
    ["False", false],
  ]);
  const multipleChoice = addQuestion(schema.QuestionType.MultipleChoice, 1, [
    ["A", false],
    ["B", true],
    ["C", false],
  ]);

  return { quiz, multipleChoice, trueFalse };
}
