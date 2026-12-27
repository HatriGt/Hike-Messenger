package com.hatrigt.hike;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

/**
 * Runs for as long as a call does. Without it Android takes the microphone and the camera away
 * soon after the screen goes off or another app is opened, and the other side hears nothing.
 */
public class CallService extends Service {

    static final String VIDEO = "video";
    private static final String CHANNEL = "call-ongoing";
    private static final int NOTE = 4180;

    private boolean may(String permission) {
        return ContextCompat.checkSelfPermission(this, permission) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        boolean video = intent != null && intent.getBooleanExtra(VIDEO, false);
        try {
            getSystemService(NotificationManager.class)
                .createNotificationChannel(new NotificationChannel(CHANNEL, "Call in progress", NotificationManager.IMPORTANCE_LOW));
            Intent open = new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
            Notification note = new NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_note)
                .setColor(ContextCompat.getColor(this, R.color.colorPrimary))
                .setContentTitle(video ? "Hike video call" : "Hike call")
                .setContentText("Tap to return to the call")
                .setCategory(NotificationCompat.CATEGORY_CALL)
                .setOngoing(true)
                .setContentIntent(PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT))
                .build();
            // Android only allows the kinds this app may use right now.
            int kinds = 0;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                if (may(Manifest.permission.RECORD_AUDIO)) kinds |= ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE;
                if (video && may(Manifest.permission.CAMERA)) kinds |= ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA;
                if (kinds == 0) {
                    stopSelf();
                    return START_NOT_STICKY;
                }
            }
            ServiceCompat.startForeground(this, NOTE, note, kinds);
        } catch (Exception error) {
            // The call goes on while Hike is open, which is better than no call.
            Log.w("Hike", "The call can't be kept going in the background", error);
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    /** Swiping Hike away ends the call. */
    @Override
    public void onTaskRemoved(Intent rootIntent) {
        stopSelf();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
