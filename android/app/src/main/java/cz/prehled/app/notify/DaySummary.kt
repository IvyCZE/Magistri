package cz.prehled.app.notify

import cz.prehled.app.data.LocalData
import cz.prehled.app.data.Snapshot
import cz.prehled.app.domain.Lesson
import cz.prehled.app.domain.Timetable
import cz.prehled.app.domain.followingTimetableDays
import cz.prehled.app.domain.parseTimeToMinutes
import java.time.LocalDate
import java.time.LocalDateTime

/** What waits on the next school day. Each list holds one subject short per test or homework task. */
data class DaySummary(val date: LocalDate, val tests: List<String>, val homework: List<String>) {
    fun isEmpty() = tests.isEmpty() && homework.isEmpty()
}

object DaySummaries {
    private val CANCELED = setOf("Canceled", "Removed")

    // The same fallback the home screen uses when the school sends no lesson times.
    private const val FALLBACK_SCHOOL_END = 15 * 60 + 30

    private fun subject(lesson: Lesson) = lesson.subjectAbbrev.ifEmpty { lesson.subjectName }

    /**
     * The summary for the next school day, or null while there is nothing to say yet: today is
     * not a school day, or the last lesson of today has not ended.
     */
    fun compute(snapshot: Snapshot, local: LocalData, now: LocalDateTime, lang: String): DaySummary? {
        val actual = snapshot.timetableActual ?: return null
        val permanent = snapshot.timetablePermanent ?: Timetable.EMPTY
        val today = now.toLocalDate()

        fun schoolDaysFrom(after: LocalDate, count: Int) =
            followingTimetableDays(today, after, count, actual, permanent, snapshot.timetableNext, lang)
                .filter { it.day?.lessons?.isNotEmpty() == true }

        val todaySelection = schoolDaysFrom(today.minusDays(1), 1).firstOrNull()
            ?.takeIf { it.day?.date == today.toString() } ?: return null
        val schoolEnd = todaySelection.day!!.lessons
            .mapNotNull { lesson -> todaySelection.hours.firstOrNull { it.id == lesson.hourId }?.endTime?.let(::parseTimeToMinutes) }
            .maxOrNull() ?: FALLBACK_SCHOOL_END
        if (now.hour * 60 + now.minute < schoolEnd) return null

        val nextDay = schoolDaysFrom(today, 10).firstOrNull()?.day ?: return null
        val date = runCatching { LocalDate.parse(nextDay.date) }.getOrNull() ?: return null

        val tests = local.testMarks.filter { it.date == nextDay.date }.mapNotNull { mark ->
            nextDay.lessons.firstOrNull { it.hourId == mark.hourId }
                ?.takeIf { it.change?.type !in CANCELED }
                ?.let(::subject)
        }
        // Homework due over a weekend or a holiday is due by the next school day.
        val homework = snapshot.homework
            .filter { hw -> !hw.done && !hw.closed && hw.deadlineDate?.let { it.isAfter(today) && !it.isAfter(date) } == true }
            .map { it.subjectAbbrev.ifEmpty { it.subjectName } }
        return DaySummary(date, tests, homework)
    }
}
