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

class OrdersWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val pendingResult = goAsync()
        val openAppIntent = PendingIntent.getActivity(
            context, 1, Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        Executors.newSingleThreadExecutor().execute {
            try {
                val data = WidgetDataFetcher.fetch()
                for (id in ids) {
                    val views = RemoteViews(context.packageName, R.layout.widget_orders)
                    views.setOnClickPendingIntent(R.id.widget_orders_root, openAppIntent)
                    if (data != null) {
                        val o1 = data.orders.getOrNull(0)
                        val o2 = data.orders.getOrNull(1)
                        val o3 = data.orders.getOrNull(2)
                        views.setTextViewText(
                            R.id.txt_order_1,
                            o1?.let { "• ${it.title} (${it.clientName}) — ${it.pct}%" } ?: "Sin órdenes activas"
                        )
                        views.setTextViewText(
                            R.id.txt_order_2,
                            o2?.let { "• ${it.title} (${it.clientName}) — ${it.pct}%" } ?: ""
                        )
                        views.setTextViewText(
                            R.id.txt_order_3,
                            o3?.let { "• ${it.title} (${it.clientName}) — ${it.pct}%" } ?: ""
                        )
                    }
                    manager.updateAppWidget(id, views)
                }
            } finally {
                pendingResult.finish()
            }
        }
    }
}
