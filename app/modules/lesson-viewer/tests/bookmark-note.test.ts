import { describe, it, expect } from "vitest";
import { setUpCourse } from "./fixtures";

const NOW = new Date(Date.UTC(2026, 10, 1, 9, 0));

describe("the Student's Bookmark and Note on the lesson", () => {
  it("toggles the Bookmark on and off", () => {
    const { viewer, base, lessons } = setUpCourse();
    const lessonId = lessons[0].id;

    expect(viewer.isBookmarked(base.user.id, lessonId)).toBe(false);
    expect(viewer.toggleBookmark(base.user.id, lessonId, NOW)).toBe(true);
    expect(viewer.isBookmarked(base.user.id, lessonId)).toBe(true);
    expect(viewer.toggleBookmark(base.user.id, lessonId, NOW)).toBe(false);
    expect(viewer.isBookmarked(base.user.id, lessonId)).toBe(false);
  });

  it("saves the Note and reads it back", () => {
    const { viewer, base, lessons } = setUpCourse();
    const lessonId = lessons[0].id;

    expect(viewer.getNote(base.user.id, lessonId)).toBeUndefined();
    const saved = viewer.saveNote(
      base.user.id,
      lessonId,
      " Remember this ",
      NOW
    );

    expect(saved.ok).toBe(true);
    expect(viewer.getNote(base.user.id, lessonId)?.body).toBe("Remember this");
  });
});
