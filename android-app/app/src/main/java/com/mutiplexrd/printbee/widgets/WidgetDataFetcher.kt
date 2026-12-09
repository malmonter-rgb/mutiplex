package com.mutiplexrd.printbee.widgets

import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

data class WidgetOrder(
    val code: String,
    val title: String,
    val clientName: String,
    val stageName: String,
    val pct: Int,
    val dueDate: String
)

data class WidgetSnapshot(
    val tenantName: String,
    val activeOrders: Int,
    val slaAlerts: Int,
    val capacityPct: Int,
    val capacityLabel: String,
    val machinesAvailable: Int,
    val machinesTotal: Int,
    val orders: List<WidgetOrder>
)

object WidgetDataFetcher {
    private const val ENDPOINT = "https://printbee.mutiplexrd.com/api/t/print-bee/widget-data"

    fun fetch(): WidgetSnapshot? {
        return try {
            val conn = (URL(ENDPOINT).openConnection() as HttpURLConnection).apply {
                connectTimeout = 8000
                readTimeout = 8000
                requestMethod = "GET"
            }
            if (conn.responseCode != 200) return null
            val body = conn.inputStream.bufferedReader().use { it.readText() }
            val json = JSONObject(body)
            val arr = json.optJSONArray("orders")
            val orders = mutableListOf<WidgetOrder>()
            if (arr != null) {
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    orders.add(
                        WidgetOrder(
                            code = o.optString("code"),
                            title = o.optString("title"),
                            clientName = o.optString("clientName"),
                            stageName = o.optString("stageName"),
                            pct = o.optInt("pct"),
                            dueDate = o.optString("dueDate")
                        )
                    )
                }
            }
            WidgetSnapshot(
                tenantName = json.optString("tenantName", "Print Bee"),
                activeOrders = json.optInt("activeOrders", 0),
                slaAlerts = json.optInt("slaAlerts", 0),
                capacityPct = json.optInt("capacityPct", 0),
                capacityLabel = json.optString("capacityLabel", "DISPONIBLE"),
                machinesAvailable = json.optInt("machinesAvailable", 0),
                machinesTotal = json.optInt("machinesTotal", 0),
                orders = orders
            )
        } catch (_: Exception) {
            null
        }
    }
}
