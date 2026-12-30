package com.northcountry.icebound;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.ApplicationExitInfo;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Process;
import android.os.SystemClock;
import android.util.Log;
import android.view.KeyEvent;
import android.view.PixelCopy;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.DateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.Set;

/**
 * Shows the game, which is one HTML file inside the app, on the whole screen.
 *
 * On some phones WebView runs the game but puts nothing on the screen. So the app looks at its own
 * screen after a start. If that is blank, it starts again another way, and remembers the way that drew.
 */
public class MainActivity extends Activity {
  // The ways to start, in the order to try them. Each letter is a choice:
  // f  load the page from its file. Without it, load it from the address the first versions used
  // q  quiet: build no shaders in the background, and do not fade the picture in
  // s  simple graphics: no shadows, no reflections and a smaller picture
  // c  clear what WebView and the graphics chip saved from earlier runs
  // d  open on the plainest scene, in place of the lake, hour and place of the last trip
  // A start can fail because of something the app saved. A fresh install then works, and no way of
  // drawing helps. So c and d come early.
  static final String[] WAYS = {"fq", "fqc", "fqcd", "fqcds", "qcd", "fcd"};
  // When none of them draws, these pages show how much of WebView works at all.
  static final String[] PROBES = {"text", "3d"};
  private static final String SITE = "https://appassets.androidplatform.net/", FILES = "file:///android_asset/";

  private WebView web;
  private String way, probe;
  private SharedPreferences start, save;
  private volatile String report = "Stopped at: opening the page";
  private volatile long stepAt;
  private volatile boolean ready, seen, shown, troubled;
  private boolean anyway;            // the player asked to play whatever the screen check says
  private final StringBuffer sizes = new StringBuffer();   // the window, and each change to it, for the help screen
  private final long born = SystemClock.elapsedRealtime();
  private static int falls;          // kept while the app starts itself again
  private Handler clock;
  private static final int SAVE_TEXT = 1;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    setVolumeControlStream(AudioManager.STREAM_MUSIC);
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams p = getWindow().getAttributes();
      p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      getWindow().setAttributes(p);
    }
    start = getSharedPreferences("start", MODE_PRIVATE);
    save = getSharedPreferences("save", MODE_PRIVATE);
    // Android can open the app later with the same request the help screen made. Obey each one once.
    long once = getIntent().getLongExtra("once", 0);
    if (once != 0 && once == start.getLong("once", 0)) setIntent(new Intent());
    else if (once != 0) start.edit().putLong("once", once).commit();
    probe = getIntent().getStringExtra("probe");
    way = getIntent().getStringExtra("way");
    anyway = getIntent().getBooleanExtra("anyway", false);
    noteSize(getResources().getConfiguration());
    if (way == null) way = start.getString("way", WAYS[0]);
    // The last start never ended, so something closed the app. Each time that happens, trust less of what is saved.
    if (start.getBoolean("starting", false) && !getIntent().hasExtra("way") && probe == null) {
      int n = Math.min(start.getInt("fell", 0) + 1, 3);
      start.edit().putInt("fell", n).commit();
      remember(start.getString("trying", "?") + ": closed. " + start.getString("step", ""));
      way = WAYS[n];
    }
    if (way.contains("c")) clean();
    starting(true);
    HandlerThread t = new HandlerThread("watch");
    t.start();
    clock = new Handler(t.getLooper());
    open();
    clock.postDelayed(watch, 2000);
  }

  // Written to the phone at once, because a crash gives no warning.
  private void starting(boolean on) {
    if (probe == null) start.edit().putBoolean("starting", on).putString("trying", way).commit();
  }

  // One line for each failed start, newest first. Settings and the help screen show them.
  private void remember(String what) {
    String now = DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(new Date());
    String all = now + ": " + what.replace('\n', ' ') + "\n" + start.getString("fails", "");
    String[] lines = all.split("\n");
    StringBuilder keep = new StringBuilder();
    for (int i = 0; i < lines.length && i < 6; i++) keep.append(i > 0 ? "\n" : "").append(lines[i]);
    start.edit().putString("fails", keep.toString()).commit();
  }

  // Drawing caches only. The journal lives in the shared preferences and in journal.txt.
  private void clean() {
    File[] saved = getCacheDir().listFiles();
    if (saved != null) for (File f : saved) if (f.isDirectory()) wipe(f);
    wipe(getCodeCacheDir());
    for (String d : new String[] {"GPUCache", "Default/GPUCache", "Default/Code Cache", "Default/DawnCache", "Default/DawnGraphiteCache", "Default/DawnWebGPUCache"})
      wipe(new File(getDataDir(), "app_webview/" + d));
  }
  private static void wipe(File f) {
    File[] in = f.listFiles();
    if (in != null) for (File g : in) wipe(g);
    if (!f.delete() && f.exists()) Log.w("Icebound", "Could not clear " + f.getName());
  }

  private void open() {
    web = new WebView(this);
    web.setBackgroundColor(0xff0c1826);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setUseWideViewPort(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100); // the game has its own text size setting
    web.addJavascriptInterface(new Bridge(), "IceApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        String url = r.getUrl().toString();
        if (!url.startsWith(SITE)) return null;
        try {
          if (url.equals(SITE + "icebound.html")) return new WebResourceResponse("text/html", "utf-8", getAssets().open("icebound.html"));
        } catch (IOException e) {
          throw new IllegalStateException("The game file is missing from the app", e);
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
      // Android can stop the page to free memory. Start it again instead of crashing. If it keeps
      // dying, stop, or the screen only flickers.
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
        Log.e("Icebound", "The page stopped. Crashed: " + d.didCrash());
        falls = SystemClock.elapsedRealtime() - stepAt < 30000 ? falls + 1 : 1;
        if (falls < 2) recreate(); else failed(d.didCrash() ? "the page keeps crashing" : "Android keeps stopping the page");
        return true;
      }
    });
    setContentView(web);
    fullScreen();
    stepAt = SystemClock.elapsedRealtime();
    web.loadUrl(probe != null ? FILES + "probe.html?" + probe : (way.contains("f") ? FILES : SITE) + "icebound.html");
  }

  // What the page tells the app, and what it asks of it. Only the pages inside the app can reach this.
  private final class Bridge {
    @JavascriptInterface public String way() { return way; }
    // The save lives in the app, so it does not depend on how the page was loaded.
    @JavascriptInterface public String get(String key) { return save.getString(key, null); }
    @JavascriptInterface public void set(String key, String value) { save.edit().putString(key, value).apply(); }
    @JavascriptInterface public void remove(String key) { save.edit().remove(key).apply(); }
    @JavascriptInterface public String journal() { return readJournal(MainActivity.this); }
    // A copy of the journal as text, for the help screen. Written whole or not at all.
    @JavascriptInterface public void keep(String code) {
      File f = new File(getFilesDir(), "journal.tmp");
      try (FileOutputStream out = new FileOutputStream(f)) {
        out.write(code.getBytes(StandardCharsets.UTF_8));
        out.getFD().sync();
      } catch (IOException e) {
        Log.w("Icebound", "Could not copy the journal", e);
        return;
      }
      if (!f.renameTo(new File(getFilesDir(), "journal.txt"))) Log.w("Icebound", "Could not copy the journal");
    }
    // The log as a text file. Android asks the player where to put it, so the app needs no permission.
    // The text waits in a file, because Android can close the app while that screen is open.
    @JavascriptInterface public void saveText(final String name, String text) {
      try (FileOutputStream out = new FileOutputStream(waiting())) {
        out.write(text.getBytes(StandardCharsets.UTF_8));
      } catch (IOException e) {
        Log.w("Icebound", "Could not write the log", e);
        textSaved(false);
        return;
      }
      runOnUiThread(new Runnable() {
        @Override public void run() {
          try {
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("text/plain").putExtra(Intent.EXTRA_TITLE, name), SAVE_TEXT);
          } catch (ActivityNotFoundException e) {
            textSaved(false);
          }
        }
      });
    }
    @JavascriptInterface public String stops() {
      String a = readStops(MainActivity.this), b = readFails(MainActivity.this);
      return a + (a.isEmpty() || b.isEmpty() ? "" : "\n") + b;
    }
    @JavascriptInterface public void step(String text) {
      report = text;
      stepAt = SystemClock.elapsedRealtime();
      if (!ready) start.edit().putString("step", text.split("\n")[0] + ". " + trip()).apply();
    }
    @JavascriptInterface public void trouble(String text) {
      report = text;
      failed("stopped");
    }
    @JavascriptInterface public void ready(String text) {
      report = text;
      ready = true;
      clock.postDelayed(new Runnable() {
        @Override public void run() { look(); }
      }, 2000);
    }
  }

  private File waiting() { return new File(getCacheDir(), "log.txt"); }

  private void textSaved(final boolean ok) {
    runOnUiThread(new Runnable() {
      @Override public void run() { web.evaluateJavascript("window.__game&&__game.textSaved(" + ok + ")", null); }
    });
  }

  @Override protected void onActivityResult(int request, int result, Intent data) {
    super.onActivityResult(request, result, data);
    if (request != SAVE_TEXT || result != RESULT_OK || data == null || data.getData() == null) return;   // the player backed out
    boolean ok = false;
    try (FileInputStream in = new FileInputStream(waiting()); OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
      if (out != null) {
        byte[] part = new byte[8192];
        for (int k; (k = in.read(part)) > 0; ) out.write(part, 0, k);
        out.flush();
        ok = true;
      }
    } catch (IOException | RuntimeException e) {
      Log.w("Icebound", "Could not save the log", e);
    }
    textSaved(ok);
  }

  static String readJournal(Context c) {
    File f = new File(c.getFilesDir(), "journal.txt");
    if (!f.exists()) return null;
    byte[] all = new byte[(int) f.length()];
    try (FileInputStream in = new FileInputStream(f)) {
      int n = 0, k;
      while (n < all.length && (k = in.read(all, n, all.length - n)) > 0) n += k;
      return n > 0 ? new String(all, 0, n, StandardCharsets.UTF_8) : null;
    } catch (IOException e) {
      return null;
    }
  }

  // The last few times the app closed by itself while the player was in it, in Android's own words.
  // The settings page shows them, so a player can send a picture. Android 11 and later keep this.
  static String readStops(Context c) {
    if (Build.VERSION.SDK_INT < 30) return "";
    StringBuilder all = new StringBuilder();
    int n = 0;
    for (ApplicationExitInfo i : c.getSystemService(ActivityManager.class).getHistoricalProcessExitReasons(null, 0, 0)) {
      String why;
      switch (i.getReason()) {
        case ApplicationExitInfo.REASON_CRASH: why = "error in the app"; break;
        case ApplicationExitInfo.REASON_CRASH_NATIVE: why = "crash in WebView or the graphics"; break;
        case ApplicationExitInfo.REASON_ANR: why = "stopped answering"; break;
        case ApplicationExitInfo.REASON_LOW_MEMORY: why = "out of memory"; break;
        case ApplicationExitInfo.REASON_SIGNALED:
          if (i.getStatus() == Process.SIGNAL_KILL) continue;      // the help screen stops the game this way
          why = "killed, signal " + i.getStatus(); break;
        default: continue;
      }
      // Android may close an app nobody is looking at. That is not a fault.
      if (i.getImportance() > ActivityManager.RunningAppProcessInfo.IMPORTANCE_VISIBLE) continue;
      String what = i.getDescription(), where = i.getProcessName();
      if (n++ > 0) all.append('\n');
      all.append(DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(new Date(i.getTimestamp()))).append(": ").append(why);
      if (!c.getPackageName().equals(where)) all.append(" (").append(where.substring(where.lastIndexOf(':') + 1)).append(')');
      if (what != null) all.append(". ").append(what.length() > 160 ? what.substring(0, 160) : what);
      if (n == 4) break;
    }
    return all.toString();
  }
  static String readFails(Context c) { return c.getSharedPreferences("start", MODE_PRIVATE).getString("fails", ""); }

  // The page or the graphics can be stuck, so this runs on a thread of its own.
  private final Runnable watch = new Runnable() {
    @Override public void run() {
      long now = SystemClock.elapsedRealtime();
      if (!shown) stepAt = now;                       // time away from the app does not count
      if (ready) return;
      if (now - stepAt > 30000) failed("too slow"); else clock.postDelayed(this, 2000);
    }
  };

  // The page says it is up. Look at the real screen: when WebView cannot draw, it is one or two flat colors.
  private void look() {
    if (!shown || troubled || seen) return;
    if (anyway) { drew(); return; }
    final Bitmap b = Bitmap.createBitmap(120, 120, Bitmap.Config.ARGB_8888);
    try {
      PixelCopy.request(getWindow(), b, new PixelCopy.OnPixelCopyFinishedListener() {
        @Override public void onPixelCopyFinished(int result) {
          if (!shown) return;          // onResume looks again
          if (result != PixelCopy.SUCCESS) return;
          Set<Integer> colors = new HashSet<>();
          for (int y = 0; y < 120; y++) for (int x = 0; x < 120; x++) colors.add(b.getPixel(x, y) & 0xf8f8f8);
          String what = colors.size() + (colors.size() == 1 ? " color, " : " colors, ") + String.format("#%06x", b.getPixel(60, 60) & 0xffffff);
          Log.i("Icebound", "On screen: " + what);
          if (probe != null || colors.size() < 6) failed(what);
          else drew();
        }
      }, clock);
    } catch (IllegalArgumentException e) {
      Log.w("Icebound", "Could not look at the screen", e);
    }
  }

  // The line of the page's report that says which trip it opened on
  private String trip() {
    int i = report.indexOf("Trip: ");
    return i < 0 ? "" : report.substring(i).split("\n")[0];
  }

  private void noteSize(Configuration c) {
    if (sizes.length() < 300) sizes.append(sizes.length() == 0 ? "" : ", ").append(c.screenWidthDp).append('x').append(c.screenHeightDp)
        .append(String.format(" at %.1f", (SystemClock.elapsedRealtime() - born) / 1000.0));
  }
  @Override public void onConfigurationChanged(Configuration c) {
    super.onConfigurationChanged(c);
    noteSize(c);
  }

  private void drew() {
    seen = true;
    if (way.length() > 0 && start.getInt("fell", 0) > 0 || getIntent().hasExtra("log")) remember("opened with " + way);
    // c and d are repairs. They are done now, so the next start goes back to the plain way.
    if (!anyway) start.edit().putString("way", way.replace("c", "").replace("d", "")).putInt("fell", 0).putBoolean("starting", false).commit();
    else starting(false);
    runOnUiThread(new Runnable() {
      @Override public void run() { web.setKeepScreenOn(true); }
    });
  }

  // This way did not work. Hand over to the help screen, which starts the next way or asks for help.
  // It has a process of its own, because this one may be stuck.
  private synchronized void failed(String why) {
    if (troubled) return;
    troubled = true;
    if (probe == null) report += "\nWindow: " + sizes;
    String log = getIntent().getStringExtra("log"), name = probe != null ? probe : way.isEmpty() ? "-" : way;
    log = (log == null ? "" : log + "\n") + name + ": " + why;
    Log.e("Icebound", log + "\n" + report);
    if (probe == null) remember(name + ": " + why + ". " + trip());
    start.edit().remove("way").putInt("fell", 0).putBoolean("starting", false).commit();
    startActivity(new Intent(this, HelpActivity.class).putExtra("log", log).putExtra("pid", Process.myPid())
        .putExtra("report", probe != null ? getIntent().getStringExtra("report") : report));
  }

  @SuppressWarnings("deprecation")
  private void fullScreen() {
    web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  @Override public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if (focus) fullScreen();
  }
  @Override protected void onPause() {
    shown = false;
    if (!seen && !troubled) starting(false);     // the player left. That is not a crash
    web.onPause();
    super.onPause();
  }
  @Override protected void onResume() {
    super.onResume();
    web.onResume();
    shown = true;
    if (!seen && !troubled) starting(true);
    if (ready && !seen) clock.postDelayed(new Runnable() {
      @Override public void run() { look(); }
    }, 2000);
  }
  @Override protected void onDestroy() {
    clock.getLooper().quit();
    web.destroy();
    super.onDestroy();
  }

  // A gamepad's B button can arrive as Back. The page reads the gamepad itself, so skip that one here.
  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    if (e.getKeyCode() == KeyEvent.KEYCODE_BACK && (e.getFlags() & KeyEvent.FLAG_FALLBACK) != 0) return true;
    return super.dispatchKeyEvent(e);
  }

  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() {
    web.evaluateJavascript("!!window.__game&&__game.goBack()", new ValueCallback<String>() {
      @Override public void onReceiveValue(String handled) {
        if (!"true".equals(handled)) moveTaskToBack(true);
      }
    });
  }
}
