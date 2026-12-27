package com.hatrigt.hike;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.view.View;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The colour behind the pages. Phones with an older web view show it behind the clock and the buttons, and
 * everyone sees it for a moment while the keyboard moves. Dark mode is chosen in Hike, so Android can't know it.
 */
@CapacitorPlugin(name = "Backdrop")
public class BackdropPlugin extends Plugin {

    private static final String COLOR = "color";

    private SharedPreferences saved() {
        return getContext().getSharedPreferences("backdrop", Context.MODE_PRIVATE);
    }

    private void paint(int color) {
        View window = getActivity().getWindow().getDecorView();
        int left = window.getPaddingLeft(), top = window.getPaddingTop(), right = window.getPaddingRight(), bottom = window.getPaddingBottom();
        getActivity().getWindow().setBackgroundDrawable(new ColorDrawable(color));
        // A new background drops the room that is kept free for the clock, the buttons and the keyboard.
        window.setPadding(left, top, right, bottom);
        getBridge().getWebView().setBackgroundColor(color);
    }

    private void paintSaved() {
        if (saved().contains(COLOR)) paint(saved().getInt(COLOR, Color.WHITE));
    }

    @Override
    public void load() {
        // The last colour, so a dark app doesn't start with a white flash.
        paintSaved();
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration config) {
        super.handleOnConfigurationChanged(config);
        // Turning the phone brings back the colour of the theme, after this.
        getBridge().getWebView().post(this::paintSaved);
    }

    @PluginMethod
    public void set(PluginCall call) {
        int color;
        try {
            color = Color.parseColor(call.getString(COLOR, ""));
        } catch (IllegalArgumentException error) {
            call.reject("Not a colour");
            return;
        }
        saved().edit().putInt(COLOR, color).apply();
        getActivity().runOnUiThread(() -> {
            paint(color);
            call.resolve();
        });
    }
}
