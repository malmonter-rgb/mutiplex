package com.mutiplexrd.printbee.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.mutiplexrd.printbee.MainActivity
import com.mutiplexrd.printbee.R
import java.util.concurrent.Executors

class SummaryWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val pendingResult = goAsync()
        val openAppIntent = PendingIntent.getActivity(
            context, 0, Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        Executors.newSingleThreadExecutor().execute {
            try {
                val data = WidgetDataFetcher.fetch()
                for (id in ids) {
                    val views = RemoteViews(context.packageName, R.layout.widget_summary)
                    views.setOnClickPendingIntent(R.id.widget_summary_root, openAppIntent)
                    if (data != null) {
                        views.setTextViewText(R.id.txt_summary_title, data.tenantName)
                        views.setTextViewText(R.id.txt_active_orders, data.activeOrders.toString())
                        views.setTextViewText(R.id.txt_sla_alerts, "${data.slaAlerts} alertas SLA")
                    }
                    manager.updateAppWidget(id, views)
                }
            } finally {
                pendingResult.finish()
            }
        }
    }
}
