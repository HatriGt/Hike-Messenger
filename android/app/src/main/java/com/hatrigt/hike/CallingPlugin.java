package com.hatrigt.hike;

import android.content.Intent;
import android.util.Log;
import android.view.WindowManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Keeps a call alive: the screen stays on while Hike shows, and the call goes on behind other apps. */
@CapacitorPlugin(name = "Calling")
public class CallingPlugin extends Plugin {

    private void keepScreenOn(boolean on) {
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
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
        call.resolve();
    }

    @PluginMethod
    public void end(PluginCall call) {
        keepScreenOn(false);
        getContext().stopService(new Intent(getContext(), CallService.class));
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        getContext().stopService(new Intent(getContext(), CallService.class));
    }
}
