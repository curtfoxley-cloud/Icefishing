package com.northcountry.icebound;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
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
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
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
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Set;

/** Shows the game, which is one HTML file inside the app, on the whole screen. */
public class MainActivity extends Activity {
  // Google reserves this host for files inside an app. The save belongs to this address, so never change it.
  private static final String SITE = "https://appassets.androidplatform.net/", HOME = SITE + "icebound.html";
  private WebView web;
  private long began;   // when the page last started, and how often it has died soon after
  private int falls;
  private boolean simple;                                  // simple graphics, for a phone that cannot draw the usual ones
  private volatile String report = "Stopped at: opening the page";
  private volatile long stepAt;
  private volatile boolean ready, shown, troubled;
  private Handler clock;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams p = getWindow().getAttributes();
      p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      getWindow().setAttributes(p);
    }
    sweep();
    simple = getIntent().getBooleanExtra("simple", getSharedPreferences("start", 0).getBoolean("simple", false));
    HandlerThread t = new HandlerThread("watch");
    t.start();
    clock = new Handler(t.getLooper());
    start();
    clock.postDelayed(watch, 2000);
  }

  private void start() {
    web = new WebView(this);
    web.setBackgroundColor(0xff0c1826);
    if (simple) web.setLayerType(View.LAYER_TYPE_HARDWARE, null);   // draw through a layer, which takes another path in WebView
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100); // the game has its own text size setting
    web.addJavascriptInterface(new Bridge(), "IceApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        if (HOME.equals(r.getUrl().toString())) {
          try {
            return new WebResourceResponse("text/html", "utf-8", getAssets().open("icebound.html"));
          } catch (IOException e) {
            throw new IllegalStateException("The game file is missing from the app", e);
          }
        }
        // Recordings, which the page asks for by file name when it first plays them.
        String url = r.getUrl().toString();
        if (url.matches("\\Q" + SITE + "\\Esounds/[a-z0-9-]+\\.(mp3|m4a|ogg|wav)")) {
          try {
            return new WebResourceResponse("audio/mpeg", null, getAssets().open(url.substring(SITE.length())));
          } catch (IOException e) {
            Log.w("Icebound", "No recording at " + url);
          }
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
      // Android can stop the page to free memory. Start it again instead of crashing. If it keeps
      // dying as it starts, stop and say so, or the screen only flickers.
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
        Log.e("Icebound", "The page stopped. Crashed: " + d.didCrash());
        falls = SystemClock.elapsedRealtime() - began < 30000 ? falls + 1 : 1;
        ((ViewGroup) v.getParent()).removeView(v);
        v.destroy();
        web = null;
        if (falls < 3) start(); else help((d.didCrash() ? "The page keeps crashing.\n" : "Android keeps stopping the page to free memory.\n") + report);
        return true;
      }
    });
    setContentView(web);
    hideBars();
    web.requestFocus();
    began = stepAt = SystemClock.elapsedRealtime();
    ready = false;
    web.loadUrl(HOME);
  }

  // What the page tells the app while it starts. It is only reachable from the game file above.
  private final class Bridge {
    @JavascriptInterface public boolean simple() { return simple; }
    @JavascriptInterface public void step(String text) {
      report = text;
      stepAt = SystemClock.elapsedRealtime();
    }
    @JavascriptInterface public void trouble(String text) { help(text); }
    @JavascriptInterface public void ready(String text) {
      report = text;
      ready = true;
      getSharedPreferences("start", 0).edit().putBoolean("simple", simple).putBoolean("clean", true).apply();
      clock.postDelayed(new Runnable() {
        @Override public void run() { look(); }
      }, 2500);
    }
    // A second copy of the journal, outside the page. Written whole or not at all.
    @JavascriptInterface public void keep(String code) {
      File f = new File(getFilesDir(), "journal.tmp");
      try (FileOutputStream out = new FileOutputStream(f)) {
        out.write(code.getBytes(StandardCharsets.UTF_8));
        out.getFD().sync();
      } catch (IOException e) {
        Log.w("Icebound", "Could not copy the journal", e);
        return;
      }
      if (!f.renameTo(new File(getFilesDir(), HelpActivity.JOURNAL))) Log.w("Icebound", "Could not copy the journal");
    }
  }

  // The page or the graphics can be stuck, so this runs on a thread of its own.
  private final Runnable watch = new Runnable() {
    @Override public void run() {
      long now = SystemClock.elapsedRealtime();
      if (!shown) stepAt = now;                       // time away from the app does not count
      if (!ready && now - stepAt > 30000) help("The game is taking too long to start.\n" + report);
      else if (!ready) clock.postDelayed(this, 2000);
    }
  };

  // The game says it is up. Look at the real screen: when WebView cannot draw, it is one or two flat colors.
  private void look() {
    if (!shown || troubled) return;
    final Bitmap b = Bitmap.createBitmap(120, 120, Bitmap.Config.ARGB_8888);
    try {
      PixelCopy.request(getWindow(), b, new PixelCopy.OnPixelCopyFinishedListener() {
        @Override public void onPixelCopyFinished(int result) {
          if (result != PixelCopy.SUCCESS || !shown) return;
          Set<Integer> colors = new HashSet<>();
          for (int y = 0; y < 120; y++) for (int x = 0; x < 120; x++) colors.add(b.getPixel(x, y) & 0xf8f8f8);
          Log.i("Icebound", "Colors on screen: " + colors.size());
          if (colors.size() < 6) help("The game started, but the phone shows an empty picture.\nColors on screen: " + colors.size() + "\n" + report);
        }
      }, clock);
    } catch (IllegalArgumentException e) {
      Log.w("Icebound", "Could not look at the screen", e);
    }
  }

  // Opens the help screen in a process of its own, because this one may be stuck.
  private synchronized void help(String why) {
    if (troubled) return;
    troubled = true;
    Log.e("Icebound", why);
    getSharedPreferences("start", 0).edit().putBoolean("clean", false).commit();
    startActivity(new Intent(this, HelpActivity.class).putExtra("why", why).putExtra("simple", simple).putExtra("pid", Process.myPid()));
  }

  // Throw away what the graphics saved for speed after an update or a bad start. The journal is
  // in "Local Storage", which this never touches.
  private void sweep() {
    SharedPreferences p = getSharedPreferences("start", 0);
    int code = 0;
    try {
      code = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
    } catch (PackageManager.NameNotFoundException e) {
      Log.w("Icebound", e);
    }
    if (p.getInt("code", 0) == code && p.getBoolean("clean", true)) return;
    p.edit().putInt("code", code).putBoolean("clean", true).apply();
    drop(getCacheDir(), false);
    drop(getCodeCacheDir(), false);
    File web = new File(getApplicationInfo().dataDir, "app_webview");
    for (File dir : new File[] {web, new File(web, "Default")}) {
      File[] in = dir.listFiles();
      if (in != null) for (File f : in) if (f.isDirectory() && f.getName().matches("(GPU|Gr|Gpu|Dawn|Graphite|Shader)\\w*Cache")) drop(f, true);
    }
  }
  private static void drop(File f, boolean self) {
    File[] in = f.listFiles();
    if (in != null) for (File x : in) drop(x, true);
    if (self && !f.delete()) Log.w("Icebound", "Could not remove " + f);
  }

  @SuppressWarnings("deprecation")
  private void hideBars() {
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
      if (c != null) {
        c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsets.Type.systemBars());
      }
    } else {
      getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
          | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
  }

  @Override public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if (focus) hideBars();
  }
  @Override protected void onPause() { super.onPause(); shown = false; if (web != null) web.onPause(); }
  @Override protected void onResume() { super.onResume(); shown = true; if (web != null) web.onResume(); }
  @Override protected void onDestroy() { clock.getLooper().quit(); if (web != null) web.destroy(); super.onDestroy(); }

  // A gamepad's B button can arrive as Back. The page reads the gamepad itself, so skip that one here.
  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    if (e.getKeyCode() == KeyEvent.KEYCODE_BACK && (e.getFlags() & KeyEvent.FLAG_FALLBACK) != 0) return true;
    return super.dispatchKeyEvent(e);
  }

  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() {
    if (web == null) {
      moveTaskToBack(true);
      return;
    }
    web.evaluateJavascript("!!window.__game&&__game.goBack()", new ValueCallback<String>() {
      @Override public void onReceiveValue(String handled) {
        if (!"true".equals(handled)) moveTaskToBack(true);
      }
    });
  }
}
