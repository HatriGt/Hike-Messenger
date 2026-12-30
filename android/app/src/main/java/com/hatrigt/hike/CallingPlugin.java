package com.hatrigt.hike;

import android.content.Context;
import android.content.Intent;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.os.PowerManager;
import android.util.Log;
import android.view.WindowManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Keeps a call alive: the screen stays on while Hike shows, and the call goes on behind other apps.
 * It also says where the sound comes out. Left alone, a call inside an app plays from the small
 * speaker at the top of the phone, which is far too quiet for a phone held in front of the face.
 */
@CapacitorPlugin(name = "Calling")
public class CallingPlugin extends Plugin {

    /** Whether the last choice was made with the button, which then holds for the rest of the call. */
    private boolean pressed;
    private boolean loud;
    private PowerManager.WakeLock atEar;

    private void keepScreenOn(boolean on) {
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            // The volume keys turn the call up and down, not music.
            getActivity().setVolumeControlStream(on ? AudioManager.STREAM_VOICE_CALL : AudioManager.USE_DEFAULT_STREAM_TYPE);
        });
    }

    private static boolean worn(int type) {
        return type == AudioDeviceInfo.TYPE_WIRED_HEADSET || type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES || type == AudioDeviceInfo.TYPE_USB_HEADSET
            || type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || type == AudioDeviceInfo.TYPE_BLE_HEADSET || type == AudioDeviceInfo.TYPE_HEARING_AID;
    }

    /** The screen goes dark against the cheek, so it can't be pressed by it. */
    private void darkAtEar(boolean on) {
        try {
            if (atEar == null) {
                PowerManager power = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
                if (!power.isWakeLockLevelSupported(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK)) return;
                atEar = power.newWakeLock(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK, "hike:call");
                atEar.setReferenceCounted(false);
            }
            if (on) atEar.acquire(4 * 60 * 60 * 1000L);
            else if (atEar.isHeld()) atEar.release();
        } catch (Exception error) {
            Log.w("Hike", "The screen stays on at the ear", error);
        }
    }

    private void route() {
        AudioManager sound = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        boolean atTheEar = false;
        try {
            sound.setMode(AudioManager.MODE_IN_COMMUNICATION);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                AudioDeviceInfo speaker = null, earpiece = null, headset = null;
                for (AudioDeviceInfo device : sound.getAvailableCommunicationDevices()) {
                    if (device.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) speaker = device;
                    else if (device.getType() == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE) earpiece = device;
                    else if (worn(device.getType())) headset = device;
                }
                AudioDeviceInfo wanted = headset != null && !pressed ? headset : loud || earpiece == null ? speaker : earpiece;
                if (wanted != null) sound.setCommunicationDevice(wanted);
                atTheEar = wanted != null && wanted == earpiece;
            } else {
                boolean wearing = sound.isWiredHeadsetOn() || sound.isBluetoothScoOn() || sound.isBluetoothA2dpOn();
                sound.setSpeakerphoneOn(loud && (pressed || !wearing));
                atTheEar = !loud && !wearing;
            }
        } catch (Exception error) {
            Log.w("Hike", "The sound of the call stays where it is", error);
        }
        darkAtEar(atTheEar);
    }

    private void quiet() {
        darkAtEar(false);
        try {
            AudioManager sound = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) sound.clearCommunicationDevice();
            else sound.setSpeakerphoneOn(false);
            sound.setMode(AudioManager.MODE_NORMAL);
        } catch (Exception error) {
            Log.w("Hike", "The sound of the call stays where it is", error);
        }
    }

    @PluginMethod
    public void begin(PluginCall call) {
        keepScreenOn(true);
        try {
            Intent service = new Intent(getContext(), CallService.class).putExtra(CallService.VIDEO, call.getBoolean("video", false));
            ContextCompat.startForegroundService(getContext(), service);
        } catch (Exception error) {
            Log.w("Hike", "The call can't be kept going in the background", error);
        }
        loud = call.getBoolean("loud", false);
        route();
        call.resolve();
    }

    @PluginMethod
    public void speaker(PluginCall call) {
        loud = call.getBoolean("loud", false);
        pressed = call.getBoolean("pressed", false) || pressed;
        route();
        call.resolve();
    }

    @PluginMethod
    public void end(PluginCall call) {
        keepScreenOn(false);
        pressed = false;
        quiet();
        getContext().stopService(new Intent(getContext(), CallService.class));
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        quiet();
        getContext().stopService(new Intent(getContext(), CallService.class));
    }
}
