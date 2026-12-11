package cz.prehled.app.widget

import cz.prehled.app.data.Snapshot
import cz.prehled.app.domain.Day
import cz.prehled.app.domain.Homework
import cz.prehled.app.domain.Hour
import cz.prehled.app.domain.Lesson
import cz.prehled.app.domain.LessonChange
import cz.prehled.app.domain.Timetable
import cz.prehled.app.widget.WidgetTestSupport.input
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder

class TimetableHomeworkTest {
    @get:Rule val tmp = TemporaryFolder()

    private val hours = listOf(Hour(1, "1", "08:00", "08:45"), Hour(2, "2", "08:55", "09:40"), Hour(3, "3", "10:00", "10:45"))

    private fun lesson(hour: Int, abbrev: String, change: LessonChange? = null) =
        Lesson("l$hour$abbrev", hour, abbrev, abbrev, abbrev, "", "", "", "", "", change)

    private fun day(date: String, dow: Int, vararg lessons: Lesson) = Day(dow, "", date, "", "WorkDay", lessons.toList())

    private fun homework(id: String, abbrev: String, deadline: String, done: Boolean = false, subjectId: String = "") =
        Homework(id, abbrev, abbrev, "", "2026-10-01", deadline, done, false, subjectId)

    private fun snapshot(days: List<Day>, homework: List<Homework>) = Snapshot(
        generatedAt = 0, language = "cs",
        timetableActual = Timetable(hours, days), timetableNext = Timetable(hours, emptyList()), timetablePermanent = Timetable.EMPTY,
        marks = emptyList(), homework = homework, unreadMessages = 0, messages = emptyList(), events = emptyList(), fetchedAt = emptyMap(),
    )

    private val canceled = LessonChange("Canceled", "", null, null, null)

    @Test
    fun homeworkMarksTheFirstHeldLessonOfItsSubjectOnTheDeadline() {
        val days = listOf(
            day("2026-10-06", 2, lesson(1, "FYZ", canceled), lesson(2, "MAT"), lesson(3, "FYZ")),
            day("2026-10-07", 3, lesson(1, "ANJ"), lesson(2, "FYZ")),
        )
        val homework = listOf(
            homework("due", "FYZ", "2026-10-06"),
            homework("twice", "FYZ", "2026-10-06"),
            homework("done", "MAT", "2026-10-06", done = true),
            homework("noLesson", "DEJ", "2026-10-06"),
            homework("byId", "AJ", "2026-10-07", subjectId = "ANJ"),
        )
        val m = TimetableModel.build(input(snapshot(days, homework), "2026-10-06T07:00:00"))
        assertEquals(listOf(false, false, true), m.lessons.map { it.hasHomework })
        assertEquals(listOf(true, false), m.followingDays.first().lessons.map { it.hasHomework })
    }

    @Test
    fun syncedHomeworkKeepsItsSubjectId() {
        val snapshot = WidgetTestSupport.snapshot(tmp.newFolder())
        assertEquals("M", snapshot.homework.single { it.id == "H1" }.subjectId)
    }
}
