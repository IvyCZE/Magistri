package cz.prehled.app.notify

import cz.prehled.app.data.Snapshot
import cz.prehled.app.data.StateStore
import cz.prehled.app.sync.SyncEngine
import cz.prehled.app.sync.SyncOutcome
import java.time.LocalDateTime

/** Decides what a finished background sync tells the user. Failures stay silent. */
object NotificationDelivery {
    fun deliver(outcome: SyncOutcome, state: StateStore, now: LocalDateTime, post: (NotificationSpec) -> Unit) {
        when (outcome) {
            is SyncOutcome.Updated -> NotificationPlanner.plan(outcome.newItems, state.prefs(), now).forEach(post)
            // One notice per expired session; signing in again re-arms it.
            SyncOutcome.SessionExpired -> if (state.claimExpiredNotice()) post(NotificationPlanner.sessionExpired(state.prefs(), now))
            is SyncOutcome.Skipped, SyncOutcome.Failed -> Unit
        }
    }

    /**
     * Once a day, after the last lesson, tells what waits on the next school day. The day is
     * claimed even when there is nothing to report, so a test marked later that evening
     * does not produce a late notification.
     */
    fun deliverSummary(snapshot: Snapshot?, state: StateStore, now: LocalDateTime, post: (NotificationSpec) -> Unit) {
        val prefs = state.prefs()
        if (snapshot == null || !prefs.notifySummary || prefs.demo || SyncEngine.isNightWindow(now, prefs)) return
        val summary = DaySummaries.compute(snapshot, state.localData(), now, prefs.language) ?: return
        if (!state.claimSummary(now.toLocalDate().toString())) return
        if (!summary.isEmpty()) post(NotificationPlanner.summary(summary, prefs, now.toLocalDate()))
    }
}
