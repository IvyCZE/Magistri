package cz.prehled.app.notify

import cz.prehled.app.data.FileStateStore
import cz.prehled.app.data.LocalData
import cz.prehled.app.data.Prefs
import cz.prehled.app.data.Snapshot
import cz.prehled.app.domain.Day
import cz.prehled.app.domain.Homework
import cz.prehled.app.domain.Hour
import cz.prehled.app.domain.Lesson
import cz.prehled.app.domain.LessonChange
import cz.prehled.app.domain.TestMark
import cz.prehled.app.domain.Timetable
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.time.LocalDate
import java.time.LocalDateTime

class DaySummaryTest {
    @get:Rule val tmp = TemporaryFolder()

    // 2026-10-06 is a Tuesday; the last lesson of every day ends at 10:45.
    private val hours = listOf(Hour(1, "1", "08:00", "08:45"), Hour(2, "2", "08:55", "09:40"), Hour(3, "3", "10:00", "10:45"))
    private val afterSchool = LocalDateTime.parse("2026-10-06T15:00:00")

    private fun lesson(hour: Int, abbrev: String, change: LessonChange? = null) =
        Lesson("l$hour$abbrev", hour, abbrev, abbrev, abbrev, "", "", "", "", "", change)

    private fun day(date: String, dow: Int, vararg lessons: Lesson) = Day(dow, "", date, "", "WorkDay", lessons.toList())

    private fun homework(id: String, abbrev: String, deadline: String, done: Boolean = false, closed: Boolean = false) =
        Homework(id, abbrev, abbrev, "", "2026-10-01", "${deadline}T00:00:00+0200", done, closed)

    private fun snapshot(actual: List<Day>, next: List<Day> = emptyList(), homework: List<Homework> = emptyList()) = Snapshot(
        generatedAt = 0, language = "cs",
        timetableActual = Timetable(hours, actual), timetableNext = Timetable(hours, next), timetablePermanent = Timetable.EMPTY,
        marks = emptyList(), homework = homework, unreadMessages = 0, messages = emptyList(), events = emptyList(), fetchedAt = emptyMap(),
    )

    private val tuesday get() = day("2026-10-06", 2, lesson(1, "FYZ"), lesson(3, "DEJ"))
    private val wednesday get() = day("2026-10-07", 3, lesson(1, "MAT"), lesson(2, "ČJL"), lesson(3, "ANJ"))

    private fun tests(vararg marks: Pair<String, Int>) = LocalData(testMarks = marks.map { TestMark(it.first, it.second, "") })

    @Test
    fun staysQuietWhileLessonsStillRun() {
        val snap = snapshot(listOf(tuesday, wednesday))
        assertNull(DaySummaries.compute(snap, LocalData(), LocalDateTime.parse("2026-10-06T10:30:00"), "cs"))
        assertNotNull(DaySummaries.compute(snap, LocalData(), LocalDateTime.parse("2026-10-06T10:45:00"), "cs"))
    }

    @Test
    fun countsTestsAndHomeworkOfTomorrow() {
        val snap = snapshot(listOf(tuesday, wednesday), homework = listOf(homework("h1", "ANJ", "2026-10-07")))
        val summary = DaySummaries.compute(snap, tests("2026-10-07" to 1, "2026-10-07" to 2), afterSchool, "cs")!!
        assertEquals(LocalDate.parse("2026-10-07"), summary.date)
        assertEquals(listOf("MAT", "ČJL"), summary.tests)
        assertEquals(listOf("ANJ"), summary.homework)
    }

    @Test
    fun fridayAfterSchoolLooksAtMondayAndCountsWeekendHomework() {
        val friday = day("2026-10-09", 5, lesson(1, "FYZ"))
        val monday = day("2026-10-12", 1, lesson(1, "MAT"), lesson(2, "DEJ"))
        val snap = snapshot(
            listOf(friday), listOf(monday),
            listOf(homework("sun", "DEJ", "2026-10-11"), homework("later", "MAT", "2026-10-13")),
        )
        val summary = DaySummaries.compute(snap, tests("2026-10-12" to 2), LocalDateTime.parse("2026-10-09T14:00:00"), "cs")!!
        assertEquals(LocalDate.parse("2026-10-12"), summary.date)
        assertEquals(listOf("DEJ"), summary.tests)
        assertEquals(listOf("DEJ"), summary.homework)
    }

    @Test
    fun saysNothingOnADayWithoutLessons() {
        val snap = snapshot(listOf(day("2026-10-09", 5, lesson(1, "FYZ"))), listOf(day("2026-10-12", 1, lesson(1, "MAT"))))
        assertNull(DaySummaries.compute(snap, LocalData(), LocalDateTime.parse("2026-10-10T15:00:00"), "cs"))
    }

    @Test
    fun ignoresWhatDoesNotWaitOnTheNextSchoolDay() {
        val canceled = lesson(3, "ANJ", LessonChange("Canceled", "", null, null, null))
        val snap = snapshot(
            listOf(tuesday, day("2026-10-07", 3, lesson(1, "MAT"), lesson(2, "ČJL"), canceled)),
            homework = listOf(
                homework("done", "MAT", "2026-10-07", done = true),
                homework("closed", "MAT", "2026-10-07", closed = true),
                homework("today", "MAT", "2026-10-06"),
                homework("later", "MAT", "2026-10-08"),
            ),
        )
        val local = tests("2026-10-07" to 3, "2026-10-07" to 9, "2026-10-08" to 1)
        val summary = DaySummaries.compute(snap, local, afterSchool, "cs")!!
        assertTrue(summary.isEmpty())
    }

    private val summary = DaySummary(LocalDate.parse("2026-10-07"), listOf("MAT", "ČJL"), listOf("ANJ"))
    private val today = LocalDate.parse("2026-10-06")

    @Test
    fun titleCountsAndTextNamesSubjects() {
        val spec = NotificationPlanner.summary(summary, Prefs(), today)
        assertEquals(NotifyCategory.SUMMARY, spec.category)
        assertEquals("Zítra (7. 10.): 2 testy a 1 úkol", spec.title)
        assertEquals("Testy: MAT, ČJL · Úkoly: ANJ", spec.text)
        assertEquals(listOf("Testy: MAT, ČJL", "Úkoly: ANJ"), spec.lines)
        assertEquals("prehled://open/timetable", spec.deepLink)
    }

    @Test
    fun laterDaysUseTheWeekdayAndCzechPlurals() {
        val monday = DaySummary(LocalDate.parse("2026-10-12"), List(5) { "MAT" }, emptyList())
        val spec = NotificationPlanner.summary(monday, Prefs(), LocalDate.parse("2026-10-09"))
        assertEquals("Pondělí (12. 10.): 5 testů", spec.title)
        assertEquals("Testy: MAT", spec.text)
        assertTrue(spec.lines.isEmpty())
        assertEquals("1 úkol", NotificationPlanner.summary(DaySummary(today, emptyList(), listOf("M")), Prefs(), today).title.substringAfter(": "))
    }

    @Test
    fun englishWording() {
        val spec = NotificationPlanner.summary(summary, Prefs(language = "en"), today)
        assertEquals("Tomorrow (7. 10.): 2 tests and 1 homework task", spec.title)
        assertEquals("Tests: MAT, ČJL · Homework: ANJ", spec.text)
    }

    private val state by lazy { FileStateStore(tmp.newFile("state.json").also { it.delete() }) }
    private val posted = mutableListOf<NotificationSpec>()

    private fun withTest() = state.setLocalData(
        JSONObject().put("testMarks", JSONArray().put(JSONObject().put("date", "2026-10-07").put("hourId", 1).put("description", ""))),
    )

    private fun deliver(at: LocalDateTime = afterSchool) =
        NotificationDelivery.deliverSummary(snapshot(listOf(tuesday, wednesday)), state, at) { posted += it }

    @Test
    fun postsOnceADay() {
        withTest()
        deliver()
        deliver(afterSchool.plusMinutes(15))
        assertEquals(1, posted.size)
        assertEquals("Zítra (7. 10.): 1 test", posted.single().title)
    }

    @Test
    fun respectsTheSettingAndNightRest() {
        withTest()
        state.setPrefs(JSONObject().put("notifySummary", false))
        deliver()
        state.setPrefs(JSONObject())
        deliver(LocalDateTime.parse("2026-10-06T23:00:00"))
        assertTrue(posted.isEmpty())
        deliver()
        assertEquals(1, posted.size)
    }

    @Test
    fun anEmptyDayIsClaimedWithoutANotification() {
        deliver()
        withTest()
        deliver(afterSchool.plusMinutes(30))
        assertTrue(posted.isEmpty())
    }
}
