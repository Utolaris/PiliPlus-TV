package tv.piliplus;

import android.graphics.drawable.GradientDrawable;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.TextView;

public final class Resume {
    private static final int TAG = 0x7f0a0215; // playerView
    // Bridge a quick reopen while the exit heartbeat is still in flight.
    private static long recentMid, recentCid, recentTime, recentPosition;
    private final long mid, cid;
    private boolean started, pending;
    private TextView hint;
    private long shownAt;

    private Resume(long mid, long cid) {
        this.mid = mid;
        this.cid = cid;
    }

    public static long prepare(FrameLayout view, long mid, long cid, long lastCid,
                               long lastTime, long duration, long initial) {
        if (view == null) return initial;
        Resume previous = (Resume)view.getTag(TAG);
        if (previous != null) {
            previous.hide(view);
            // Rebuilding the media source (quality, codec or foreground change)
            // must use the current position, not the last server response.
            if (previous.mid == mid && previous.cid == cid) {
                previous.pending = false;
                return initial;
            }
            initial = 0;
        }
        Resume session = new Resume(mid, cid);
        view.setTag(TAG, session);
        long position = initial;
        if (mid > 0 && cid > 0) {
            if (lastCid > 0 && lastCid != cid) position = 0;
            else if (lastTime != 0) position = lastTime;
            if (recentMid == mid && recentCid == cid && SystemClock.elapsedRealtime()-recentTime < 60000)
                position = recentPosition;
        }
        if (position <= 1 || (duration > 0 && position >= duration - 1000)) return 0;
        session.pending = true;
        return position;
    }

    public static void save(FrameLayout view, long position) {
        if (view == null) return;
        Resume session = (Resume)view.getTag(TAG);
        if (session == null) return;
        session.hide(view);
        if (!session.started || session.mid <= 0 || session.cid <= 0) return;
        recentMid = session.mid;
        recentCid = session.cid;
        recentTime = SystemClock.elapsedRealtime();
        recentPosition = position;
    }

    public static void playing(final FrameLayout view, long position) {
        if (view == null) return;
        final Resume session = (Resume)view.getTag(TAG);
        if (session == null) return;
        session.started = true;
        if (!session.pending) return;
        session.pending = false;
        if (position <= 1) return;
        float unit = view.getResources().getDisplayMetrics().widthPixels / 1920f;
        final TextView text = new TextView(view.getContext());
        text.setText(0x7f1201d9);
        text.setTextColor(0xffffffff);
        text.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, 32 * unit);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xe61b1c24);
        bg.setCornerRadius(36 * unit);
        text.setBackground(bg);
        int x = Math.round(32 * unit), y = Math.round(15 * unit);
        text.setPadding(x,y,x,y);
        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(-2,-2,Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        params.bottomMargin = Math.round(84 * unit);
        session.hint = text;
        session.shownAt = SystemClock.uptimeMillis();
        final View root = view.getRootView();
        root.setTag(TAG, view);
        view.addView(text, params);
        root.postDelayed(new Runnable() {
            public void run() {
                if (session.hint == text) {
                    if (root.getTag(TAG) == view) root.setTag(TAG, null);
                    session.hide(view);
                }
            }
        }, 5000);
    }

    private void hide(FrameLayout view) {
        if (hint == null) return;
        if (view.getRootView().getTag(TAG) == view) view.getRootView().setTag(TAG, null);
        view.removeView(hint);
        hint = null;
    }

    public static FrameLayout restart(android.app.Activity host, KeyEvent event) {
        // Leaving touch mode can consume the first direction key press. Accept
        // its release only if the press began while the hint was visible.
        boolean left = event.getKeyCode() == KeyEvent.KEYCODE_DPAD_LEFT;
        if (!left && event.getAction() != KeyEvent.ACTION_DOWN) return null;
        View root = host.getWindow().getDecorView();
        FrameLayout view = (FrameLayout)root.getTag(TAG);
        if (view == null) return null;
        Resume session = (Resume)view.getTag(TAG);
        if (event.getDownTime() < session.shownAt || session.hint == null) return null;
        session.hide(view);
        return left && !event.isCanceled() && event.getRepeatCount() == 0
            && view.isShown() ? view : null;
    }
}
