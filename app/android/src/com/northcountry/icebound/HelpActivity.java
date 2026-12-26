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
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** Says why the game did not start, and offers other ways to start it. Draws nothing through WebView. */
public class HelpActivity extends Activity {
  static final String JOURNAL = "journal.txt";     // the game's own copy code, see src/carry.js
  private LinearLayout box;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    final int pad = Math.round(24 * getResources().getDisplayMetrics().density);
    box = new LinearLayout(this);
    box.setOrientation(LinearLayout.VERTICAL);
    box.setPadding(pad, pad * 2, pad, pad * 2);
    say("Icebound could not start", 26);
    say("Your journal is safe. Please send a picture of this screen, then try simple graphics.", 17);
    say(getIntent().getStringExtra("why") + "\n" + phone(), 14);
    button("Start with simple graphics", new Runnable() {
      @Override public void run() { again(true); }
    });
    button("Start the usual way", new Runnable() {
      @Override public void run() { again(false); }
    });
    final String code = journal();
    if (code != null) button("Copy my journal", new Runnable() {
      @Override public void run() {
        getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Icebound journal", code));
        say("Copied. Paste it somewhere safe, like a note to yourself.", 15);
      }
    });
    ScrollView all = new ScrollView(this);
    all.setFillViewport(true);
    all.setBackgroundColor(0xff0c1826);
    all.addView(box);
    setContentView(all);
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
    return "Game " + app + (getIntent().getBooleanExtra("simple", false) ? ", simple graphics" : ", usual graphics") + "\nWebView " + web + "\n" + Build.MODEL + ", Android " + Build.VERSION.RELEASE + ", " + Build.ID;
  }

  private String journal() {
    File f = new File(getFilesDir(), JOURNAL);
    byte[] all = new byte[(int) f.length()];
    try (FileInputStream in = new FileInputStream(f)) {
      int n = 0, k;
      while (n < all.length && (k = in.read(all, n, all.length - n)) > 0) n += k;
      return n > 0 ? new String(all, 0, n, StandardCharsets.UTF_8) : null;
    } catch (IOException e) {
      return null;     // nothing caught yet
    }
  }

  // Stop the stuck game first, then start a fresh one.
  private void again(final boolean simple) {
    int pid = getIntent().getIntExtra("pid", 0);
    if (pid > 0 && pid != Process.myPid()) Process.killProcess(pid);
    new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
      @Override public void run() {
        startActivity(new Intent(HelpActivity.this, MainActivity.class).putExtra("simple", simple).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
      }
    }, 600);
  }
  @Override public void onBackPressed() { moveTaskToBack(true); }
}
