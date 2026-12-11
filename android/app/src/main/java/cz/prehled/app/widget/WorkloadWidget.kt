package cz.prehled.app.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.Action
import androidx.glance.action.ActionParameters
import androidx.glance.action.actionParametersOf
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.currentState
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.text.Text
import androidx.glance.unit.ColorProvider
import cz.prehled.app.R

// ------------------------------------------------------- Tests and homework

/** The day the user paged to, counted from the widget's first day. */
private val DAY_OFFSET = intPreferencesKey("workloadDayOffset")

/** The first day the offset was counted from; once the first day moves on, the widget starts over there. */
private val DAY_ANCHOR = stringPreferencesKey("workloadDayAnchor")

private val SHIFT_DELTA = ActionParameters.Key<Int>("delta")
private val SHIFT_ANCHOR = ActionParameters.Key<String>("anchor")
private val SHIFT_LAST = ActionParameters.Key<Int>("last")

/** Same colours as the test and homework marks in the web app; no Material role matches them. */
private val TEST_ICON = ColorProvider(Color(0xFFEC4899))
private val HOMEWORK_ICON = ColorProvider(Color(0xFF10B981))

private fun workloadIndex(state: Preferences, model: WorkloadModel): Int {
    val anchor = model.days.firstOrNull()?.date?.toString() ?: return 0
    if (state[DAY_ANCHOR] != anchor) return 0
    return (state[DAY_OFFSET] ?: 0).coerceIn(0, model.days.lastIndex)
}

class WorkloadWidget : GlanceAppWidget() {
    override val sizeMode = SizeMode.Exact

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideLive(context, this) { input, colors -> WorkloadContent(input, colors) }
    }
}

class WorkloadWidgetReceiver : PrehledGlanceReceiver() {
    override val glanceAppWidget: GlanceAppWidget = WorkloadWidget()
}

class ShiftWorkloadDayAction : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        val delta = parameters[SHIFT_DELTA] ?: return
        val anchor = parameters[SHIFT_ANCHOR] ?: return
        val last = parameters[SHIFT_LAST] ?: 0
        updateAppWidgetState(context, glanceId) { prefs ->
            val current = if (prefs[DAY_ANCHOR] == anchor) prefs[DAY_OFFSET] ?: 0 else 0
            prefs[DAY_ANCHOR] = anchor
            prefs[DAY_OFFSET] = (current + delta).coerceIn(0, last)
        }
        WorkloadWidget().update(context, glanceId)
    }
}

@Composable
private fun WorkloadContent(input: WidgetInputs, colors: WidgetColors) {
    val t = input.text
    val model = WorkloadModel.build(input)
    val index = workloadIndex(currentState<Preferences>(), model)
    val day = model.days.getOrNull(index)
    WidgetShell(input, colors, t.pick("Testy a úkoly", "Tests and homework"), null, "prehled://open/timetable", compact = true, section = "timetableActual", showHeader = false) {
        if (day == null) {
            StatusText(model.emptyText ?: t.noTimetable, colors)
        } else {
            val anchor = model.days.first().date.toString()
            fun shift(delta: Int): Action = actionRunCallback<ShiftWorkloadDayAction>(
                actionParametersOf(SHIFT_DELTA to delta, SHIFT_ANCHOR to anchor, SHIFT_LAST to model.days.lastIndex),
            )
            Row(modifier = GlanceModifier.fillMaxSize(), verticalAlignment = Alignment.CenterVertically) {
                DayArrow(R.drawable.ic_widget_chevron_left, t.pick("Předchozí den", "Previous day"), if (index > 0) shift(-1) else null, colors)
                // Both rows are centred on their own, so each sits in the middle between the arrows.
                // The bottom padding lifts the text a little: every TextView keeps the font's full top
                // padding, which is taller than the room under the baseline, so the glyphs sit low otherwise.
                Column(modifier = GlanceModifier.defaultWeight().padding(bottom = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Row(verticalAlignment = Alignment.Bottom) {
                        Text(day.dayLabel, style = textStyle(colors.cp("onSurface"), 20, bold = true), maxLines = 1)
                        RowSpacer(5.dp)
                        Text("(${day.dateText})", style = textStyle(colors.cp("onSurface"), 17), maxLines = 1)
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        val parts = listOfNotNull(
                            day.tests.size.takeIf { it > 0 }?.let { Triple(R.drawable.ic_widget_test, TEST_ICON, t.testCount(it)) },
                            day.homework.size.takeIf { it > 0 }?.let { Triple(R.drawable.ic_widget_homework, HOMEWORK_ICON, t.homeworkCount(it)) },
                        )
                        if (parts.isEmpty()) {
                            Text(t.pick("Žádné testy ani úkoly", "No tests or homework"), style = textStyle(colors.cp("onSurfaceVariant"), 15), maxLines = 1)
                        }
                        parts.forEachIndexed { i, (icon, tint, label) ->
                            if (i > 0) RowSpacer(12.dp)
                            Image(provider = ImageProvider(icon), contentDescription = null, modifier = GlanceModifier.size(16.dp), colorFilter = ColorFilter.tint(tint))
                            RowSpacer(4.dp)
                            Text(label, style = textStyle(colors.cp("onSurface"), 15), maxLines = 1)
                        }
                    }
                }
                DayArrow(R.drawable.ic_widget_chevron_right, t.pick("Další den", "Next day"), if (index < model.days.lastIndex) shift(1) else null, colors)
            }
        }
    }
}

/** Swallows a tap, so a tap on a dimmed arrow does not fall through to the widget and open the app. */
class IgnoreTapAction : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) = Unit
}

/**
 * A plain chevron in a 44 dp touch target. Without [action] it marks the end of the range: dimmed
 * and inert, but it keeps its place so the text stays centred.
 */
@Composable
private fun DayArrow(icon: Int, label: String, action: Action?, colors: WidgetColors) {
    val enabled = action != null
    val tint = if (enabled) colors.cp("primary") else ColorProvider(Color(colors["onSurfaceVariant"]).copy(alpha = 0.3f))
    val target = GlanceModifier.size(44.dp).cornerRadius(22.dp)
    val modifier = if (action != null) target.clickable(action)
        else target.clickable(actionRunCallback<IgnoreTapAction>(), rippleOverride = R.drawable.widget_no_ripple)
    Box(modifier = modifier, contentAlignment = Alignment.Center) {
        Image(
            provider = ImageProvider(icon),
            contentDescription = if (enabled) label else null,
            modifier = GlanceModifier.size(26.dp),
            colorFilter = ColorFilter.tint(tint),
        )
    }
}
