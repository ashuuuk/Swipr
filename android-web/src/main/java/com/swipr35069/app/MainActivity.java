package com.swipr35069.app;

import android.net.Uri;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

public final class MainActivity extends LauncherActivity {
    @Override
    protected Uri getLaunchingUrl() {
        return Uri.parse("https://swipr-35069.web.app/");
    }
}
