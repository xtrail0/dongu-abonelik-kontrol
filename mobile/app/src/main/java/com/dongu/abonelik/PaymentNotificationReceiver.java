package com.dongu.abonelik;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

public class PaymentNotificationReceiver extends BroadcastReceiver {

    public static final String CHANNEL_ID = "dongu_payment_reminders";
    public static final String ACTION_FIRE = "com.dongu.abonelik.ACTION_FIRE_PAYMENT_NOTIFICATION";
    public static final String PREFS_NAME = "dongu_mobile_prefs";
    public static final String KEY_NOTIF_ENABLED = "notif_enabled";
    public static final String KEY_NOTIF_SCHEDULE = "notif_schedule_json";

    private static final String EXTRA_NOTIF_ID = "notif_id";
    private static final String EXTRA_TITLE = "notif_title";
    private static final String EXTRA_BODY = "notif_body";
    private static final int BASE_REQUEST_CODE = 2200;
    private static final int MAX_ALARMS = 16;
    private static final int CLEAR_RANGE = 20;

    public static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel existing = nm.getNotificationChannel(CHANNEL_ID);
            if (existing == null) {
                NotificationChannel channel = new NotificationChannel(
                        CHANNEL_ID,
                        "Ödeme Hatırlatmaları",
                        NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Abonelik ödeme günü bildirimleri");
                channel.enableVibration(true);
                nm.createNotificationChannel(channel);
            }
        }
    }

    public static boolean hasNotificationPermission(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    public static boolean showNotification(Context context, int notifId, String title, String body) {
        ensureChannel(context);
        if (!hasNotificationPermission(context)) {
            return false;
        }
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return false;

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent contentIntent = PendingIntent.getActivity(context, notifId, openIntent, piFlags);

        String safeTitle = title != null && !title.isEmpty() ? title : "Döngü — Ödeme Hatırlatması";
        String safeBody = body != null ? body : "";

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(context, CHANNEL_ID)
                : new Notification.Builder(context);

        builder.setSmallIcon(R.drawable.ic_stat_dongu)
                .setContentTitle(safeTitle)
                .setContentText(safeBody)
                .setStyle(new Notification.BigTextStyle().bigText(safeBody))
                .setAutoCancel(true)
                .setContentIntent(contentIntent)
                .setCategory(Notification.CATEGORY_REMINDER);

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            builder.setPriority(Notification.PRIORITY_HIGH);
        }

        nm.notify(notifId, builder.build());
        return true;
    }

    public static void cancelAllScheduled(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        int piFlags = PendingIntent.FLAG_NO_CREATE;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        for (int i = 0; i < CLEAR_RANGE; i++) {
            Intent intent = new Intent(context, PaymentNotificationReceiver.class);
            intent.setAction(ACTION_FIRE);
            PendingIntent pi = PendingIntent.getBroadcast(context, BASE_REQUEST_CODE + i, intent, piFlags);
            if (pi != null) {
                am.cancel(pi);
                pi.cancel();
            }
        }
    }

    public static void scheduleFromPrefs(Context context) {
        cancelAllScheduled(context);
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_NOTIF_ENABLED, false);
        if (!enabled) return;

        ensureChannel(context);
        if (!hasNotificationPermission(context)) return;

        String raw = prefs.getString(KEY_NOTIF_SCHEDULE, "[]");
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        try {
            JSONArray arr = new JSONArray(raw);
            long now = System.currentTimeMillis();
            int scheduled = 0;

            for (int i = 0; i < arr.length() && scheduled < MAX_ALARMS; i++) {
                JSONObject obj = arr.optJSONObject(i);
                if (obj == null) continue;
                long triggerAt = obj.optLong("triggerAt", 0L);
                if (triggerAt <= now - 60000L) continue;
                if (triggerAt < now + 2000L) {
                    triggerAt = now + 2000L;
                }

                String title = obj.optString("title", "Döngü — Ödeme Günü");
                String body = obj.optString("body", "");
                int reqCode = BASE_REQUEST_CODE + scheduled;

                Intent fireIntent = new Intent(context, PaymentNotificationReceiver.class);
                fireIntent.setAction(ACTION_FIRE);
                fireIntent.putExtra(EXTRA_NOTIF_ID, reqCode);
                fireIntent.putExtra(EXTRA_TITLE, title);
                fireIntent.putExtra(EXTRA_BODY, body);

                int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    piFlags |= PendingIntent.FLAG_IMMUTABLE;
                }
                PendingIntent pi = PendingIntent.getBroadcast(context, reqCode, fireIntent, piFlags);

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                }
                scheduled++;
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (ACTION_FIRE.equals(action)) {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            if (!prefs.getBoolean(KEY_NOTIF_ENABLED, false)) {
                return;
            }
            int notifId = intent.getIntExtra(EXTRA_NOTIF_ID, BASE_REQUEST_CODE);
            String title = intent.getStringExtra(EXTRA_TITLE);
            String body = intent.getStringExtra(EXTRA_BODY);
            showNotification(context, notifId, title, body);
            scheduleFromPrefs(context);
        } else if (Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            scheduleFromPrefs(context);
        }
    }
}
