package tv.piliplus;

import android.content.Context;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.Toast;

public final class Tv {
    private static final String LIVE = "liveEnabled";

    private static SharedPreferences settings(Context context) {
        return context.getSharedPreferences("BLBL",Context.MODE_PRIVATE);
    }

    private static final String CONFIRM_EXIT = "confirmVideoExit";

    public static boolean confirmExit(Context context) {
        return settings(context).getBoolean(CONFIRM_EXIT,false);
    }

    public static String exitStatus(Context context) {
        return confirmExit(context) ? "已开启" : "已关闭";
    }

    public static String toggleExit(View row) {
        Context context = row.getContext();
        settings(context).edit().putBoolean(CONFIRM_EXIT,!confirmExit(context)).apply();
        return exitStatus(context);
    }

    public static boolean live(Context context) {
        return settings(context).getBoolean(LIVE,false);
    }

    public static void syncTab(View tab) {
        tab.setVisibility(live(tab.getContext()) ? View.VISIBLE : View.GONE);
    }

    public static void restoreHome(android.app.Activity host) {
        if (live(host)) return;
        final View home = host.findViewById(0x7f0a007f);
        // The settings back-stack pop must complete before another tab transaction.
        home.post(new Runnable() {
            public void run() {
                if (home.isAttachedToWindow()) {
                    home.performClick();
                    home.requestFocus();
                }
            }
        });
    }

    public static String toggle(View row) {
        Context context = row.getContext();
        boolean enabled = !live(context);
        settings(context).edit().putBoolean(LIVE,enabled).apply();
        View tab = row.getRootView().findViewById(0x7f0a0084);
        if (tab != null) syncTab(tab);
        return enabled ? "已开启" : "已关闭";
    }

    public static String status(Context context) {
        return live(context) ? "已开启" : "已关闭";
    }

    public static int defaultValue(String key,int fallback) {
        if ("theme".equals(key)) return 3;
        if ("dmSwitch".equals(key)) return 0;
        if ("imageQualityLevel".equals(key)) return 3;
        return fallback;
    }

    public static void project(View row) {
        Context context = row.getContext();
        android.net.Uri repo = android.net.Uri.parse("https://github.com/Utolaris/PiliPlus-TV");
        try {
            context.startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW,repo));
        } catch (android.content.ActivityNotFoundException e) {
            Toast.makeText(context,repo.toString(),Toast.LENGTH_LONG).show();
        }
    }
}
