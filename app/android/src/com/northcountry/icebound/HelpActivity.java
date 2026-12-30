package com.northcountry.icebound;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Process;
import android.util.Log;
import android.view.View;
import android.webkit.WebView;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** Starts the game the next way when one did not draw. After the last one, says what happened. Draws nothing through WebView. */
public class HelpActivity extends Activity {
  private LinearLayout box;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    final int pad = Math.round(24 * getResources().getDisplayMetrics().density);
    box = new LinearLayout(this);
    box.setOrientation(LinearLayout.VERTICAL);
    box.setPadding(pad, pad * 2, pad, pad * 2);
    String log = getIntent().getStringExtra("log");
    int tried = log.split("\n").length;
    if (next(log)) {
      say("Icebound", 26);
      say("The screen stayed blank. Trying another way, " + (tried + 1) + " of up to " + (MainActivity.WAYS.length + MainActivity.PROBES.length) + ".", 17);
    } else {
      say("Icebound could not start", 26);
      say("The app tried every way it knows. Please send a picture of this screen.", 17);
      String stops = MainActivity.readStops(this);
      say(log + "\n" + getIntent().getStringExtra("report") + "\n" + phone() + (stops.isEmpty() ? "" : "\nClosed by itself:\n" + stops), 14);
      button("Try again", new Runnable() {
        @Override public void run() { again(new Intent()); }
      });
      button("Keep playing anyway", new Runnable() {
        // What is behind this screen is the last test page, so start the game itself.
        @Override public void run() { again(new Intent().putExtra("way", MainActivity.WAYS[2]).putExtra("anyway", true)); }
      });
      final String code = MainActivity.readJournal(this);
      if (code != null) button("Copy my journal", new Runnable() {
        @Override public void run() {
          getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Icebound journal", code));
          say("Copied. Paste it somewhere safe, like a note to yourself.", 15);
        }
      });
    }
    ScrollView all = new ScrollView(this);
    all.setFillViewport(true);
    all.setBackgroundColor(0xff0c1826);
    all.addView(box);
    setContentView(all);
  }

  // Start the way after the last one tried. A start after a crash begins partway down the list.
  private boolean next(String log) {
    String done = "\n" + log;
    Intent i = new Intent().putExtra("log", log).putExtra("report", getIntent().getStringExtra("report"));
    int from = 0;
    for (int k = 0; k < MainActivity.WAYS.length; k++) if (done.contains("\n" + MainActivity.WAYS[k] + ": ")) from = k + 1;
    if (from < MainActivity.WAYS.length) return again(i.putExtra("way", MainActivity.WAYS[from]));
    for (String p : MainActivity.PROBES) if (!done.contains("\n" + p + ": ")) return again(i.putExtra("probe", p));
    return false;
  }

  private void say(String text, int size) {
    TextView t = new TextView(this);
    t.setText(text);
    t.setTextColor(0xfff2f7fb);
    t.setTextSize(size);
    t.setPadding(0, 0, 0, box.getPaddingLeft() / 2);
    box.addView(t);
  }
  private void button(String text, final Runnable go) {
    Button b = new Button(this);
    b.setText(text);
    b.setAllCaps(false);
    b.setTextSize(17);
    b.setOnClickListener(new View.OnClickListener() {
      @Override public void onClick(View v) { go.run(); }
    });
    box.addView(b);
  }

  private String phone() {
    String app = "unknown", web = "unknown";
    try {
      app = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
      PackageInfo w = WebView.getCurrentWebViewPackage();
      if (w != null) web = w.versionName + " (" + w.packageName + ")";
    } catch (Exception e) {
      Log.w("Icebound", e);
    }
    return "Game " + app + "\nWebView " + web + "\n" + Build.MODEL + ", Android " + Build.VERSION.RELEASE + ", " + Build.ID;
  }

  // Stop the stuck game first, then start a fresh one.
  private boolean again(final Intent with) {
    int pid = getIntent().getIntExtra("pid", 0);
    if (pid > 0 && pid != Process.myPid()) Process.killProcess(pid);
    new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
      @Override public void run() {
        startActivity(with.putExtra("once", System.currentTimeMillis()).setClass(HelpActivity.this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
      }
    }, 900);
    return true;
  }
  @Override public void onBackPressed() { moveTaskToBack(true); }
}
