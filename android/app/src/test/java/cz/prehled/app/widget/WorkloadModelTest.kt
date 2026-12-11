package cz.prehled.app.widget

import cz.prehled.app.data.Snapshot
import cz.prehled.app.domain.Day
import cz.prehled.app.domain.Homework
import cz.prehled.app.domain.Hour
import cz.prehled.app.domain.Lesson
import cz.prehled.app.domain.LessonChange
import cz.prehled.app.domain.TestMark
import cz.prehled.app.domain.Timetable
import cz.prehled.app.widget.WidgetTestSupport.input
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class WorkloadModelTest {
    // 2026-10-06 is a Tuesday; the last lesson of every day ends at 10:45.
    private val hours = listOf(Hour(1, "1", "08:00", "08:45"), Hour(2, "2", "08:55", "09:40"), Hour(3, "3", "10:00", "10:45"))

    private fun lesson(hour: Int, abbrev: String, change: LessonChange? = null) =
        Lesson("l$hour$abbrev", hour, abbrev, abbrev, abbrev, "", "", "", "", "", change)

    private fun day(date: String, dow: Int, vararg lessons: Lesson) = Day(dow, "", date, "", "WorkDay", lessons.toList())

    private fun homework(id: String, abbrev: String, deadline: String, done: Boolean = false) =
        Homework(id, abbrev, abbrev, "", "2026-10-01", "${deadline}T00:00:00+0200", done, false)

    private fun snapshot(actual: List<Day>, next: List<Day> = emptyList(), homework: List<Homework> = emptyList()) = Snapshot(
        generatedAt = 0, language = "cs",
        timetableActual = Timetable(hours, actual), timetableNext = Timetable(hours, next), timetablePermanent = Timetable.EMPTY,
        marks = emptyList(), homework = homework, unreadMessages = 0, messages = emptyList(), events = emptyList(), fetchedAt = emptyMap(),
    )

    private val week = listOf(
        day("2026-10-05", 1, lesson(1, "ZEM")),
        day("2026-10-06", 2, lesson(1, "FYZ"), lesson(3, "DEJ")),
        day("2026-10-07", 3, lesson(1, "MAT"), lesson(2, "ČJL"), lesson(3, "ANJ")),
        day("2026-10-08", 4, lesson(1, "BIO")),
        day("2026-10-09", 5, lesson(1, "CHE")),
    )
    private val nextWeek = listOf(day("2026-10-12", 1, lesson(1, "MAT"), lesson(2, "DEJ")), day("2026-10-13", 2, lesson(1, "FYZ")))

    @Test
    fun startsTodayWhileLessonsRunAndCountsOnlyTodaysHomework() {
        val snap = snapshot(week, homework = listOf(homework("today", "DEJ", "2026-10-06"), homework("tomorrow", "ANJ", "2026-10-07")))
        val m = WorkloadModel.build(input(snap, "2026-10-06T10:30:00", testMarks = listOf(TestMark("2026-10-06", 3, ""))))
        val first = m.days.first()
        assertEquals(LocalDate.parse("2026-10-06"), first.date)
        assertEquals("Dnes", first.dayLabel)
        assertEquals("6.10.", first.dateText)
        assertEquals(listOf("DEJ"), first.tests)
        assertEquals(listOf("DEJ"), first.homework)
        assertEquals(listOf("ANJ"), m.days[1].homework)
    }

    @Test
    fun movesToTomorrowOnceSchoolEnds() {
        val canceled = LessonChange("Canceled", "", "", null, null)
        val snap = snapshot(week.map { if (it.date == "2026-10-07") it.copy(lessons = listOf(lesson(1, "MAT"), lesson(2, "ČJL", canceled))) else it })
        val marks = listOf(TestMark("2026-10-07", 1, ""), TestMark("2026-10-07", 2, ""), TestMark("2026-10-07", 3, ""))
        val first = WorkloadModel.build(input(snap, "2026-10-06T10:45:00", testMarks = marks)).days.first()
        assertEquals(LocalDate.parse("2026-10-07"), first.date)
        assertEquals("Zítra", first.dayLabel)
        assertEquals("7.10.", first.dateText)
        // A canceled lesson or an hour without a lesson holds no test.
        assertEquals(listOf("MAT"), first.tests)
    }

    @Test
    fun fridayAfterSchoolStartsOnMondayWithWeekendHomework() {
        val snap = snapshot(
            week, nextWeek,
            listOf(homework("sat", "DEJ", "2026-10-10"), homework("mon", "MAT", "2026-10-12"), homework("tue", "FYZ", "2026-10-13"), homework("done", "MAT", "2026-10-12", done = true)),
        )
        val m = WorkloadModel.build(input(snap, "2026-10-09T14:00:00"))
        assertEquals(listOf("2026-10-12", "2026-10-13"), m.days.map { it.date.toString() })
        assertEquals("Pondělí", m.days[0].dayLabel)
        assertEquals("12.10.", m.days[0].dateText)
        assertEquals(listOf("DEJ", "MAT"), m.days[0].homework)
        assertEquals(listOf("FYZ"), m.days[1].homework)
    }

    @Test
    fun pagesOnlyThroughSchoolDaysAndSaysWhenThereIsNoTimetable() {
        val m = WorkloadModel.build(input(snapshot(week, nextWeek), "2026-10-05T07:00:00"))
        assertEquals(7, m.days.size)
        assertTrue(m.days.none { it.date.dayOfWeek.value >= 6 })
        assertEquals("Rozvrh není k dispozici", WorkloadModel.build(input(null, "2026-10-05T07:00:00")).emptyText)
    }

    @Test
    fun countsReadNaturally() {
        val cs = WidgetText("cs")
        assertEquals(listOf("0 testů", "1 test", "3 testy", "5 testů"), listOf(0, 1, 3, 5).map(cs::testCount))
        assertEquals(listOf("0 úkolů", "1 úkol", "2 úkoly", "7 úkolů"), listOf(0, 1, 2, 7).map(cs::homeworkCount))
        val en = WidgetText("en")
        assertEquals(listOf("0 tests", "1 test", "1 homework task", "2 homework tasks"), listOf(en.testCount(0), en.testCount(1), en.homeworkCount(1), en.homeworkCount(2)))
    }
}
