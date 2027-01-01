package app.route.bloqueo;

import android.accessibilityservice.AccessibilityService;
import android.annotation.SuppressLint;
import android.app.KeyguardManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.PixelFormat;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.telecom.TelecomManager;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import android.view.inputmethod.InputMethodInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

/**
 * Mira qué app tienes delante y, si estamos en un foco y no está permitida, pone un telón encima.
 * El telón es una ventana de accesibilidad, no una pantalla nueva: Xiaomi no deja abrir pantallas desde segundo plano.
 */
public final class Vigia extends AccessibilityService {
    /** El servicio en marcha, para que Entrada e Inicio puedan avisarle. */
    static Vigia yo;

    private static final String CHROME = "com.android.chrome";
    private static final String SALIR = "Mantén pulsado 10 segundos para quitar el bloqueo";
    /** Lo que hace falta para llamar, contestar, apagar la alarma, desbloquear y llegar a los ajustes. Esto no se cierra nunca. */
    private static final String[] ESENCIALES = {
        "android", "com.android.intentresolver", "com.android.systemui", "com.android.settings", "com.android.permissioncontroller", "com.google.android.permissioncontroller", "com.google.android.gms",
        "com.android.phone", "com.android.server.telecom", "com.android.incallui", "com.google.android.dialer", "com.android.emergency",
        "com.android.deskclock", "com.google.android.deskclock", "com.miui.securitycenter"
    };

    private final Handler reloj = new Handler(Looper.getMainLooper());
    private final Runnable toca = this::cambio;
    private final Runnable segundero = this::contar;
    private final Set<String> siempre = new HashSet<>();
    private final Set<String> casa = new HashSet<>();
    private WindowManager ventanas;
    private View telon;
    private TextView queda;
    private long hasta;
    private long aCasa;
    private boolean routeInstalada;
    private String paquete = "";
    private String clase = "";

    @Override
    protected void onServiceConnected() {
        yo = this;
        ventanas = (WindowManager) getSystemService(WINDOW_SERVICE);
        preparar();
        cambio();
    }

    @Override
    public boolean onUnbind(Intent i) {
        yo = null;
        reloj.removeCallbacksAndMessages(null);
        quitar();
        return super.onUnbind(i);
    }

    @Override
    public void onInterrupt() {}

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED || e.getPackageName() == null || e.getClassName() == null) return;
        String p = e.getPackageName().toString();
        String c = e.getClassName().toString();
        if (!esPantalla(p, c)) return;
        paquete = p;
        clase = c;
        mirar();
    }

    /** Los avisos, los menús y el teclado también mandan eventos: solo cuenta lo que es una pantalla de verdad. */
    private boolean esPantalla(String p, String c) {
        try {
            getPackageManager().getActivityInfo(new ComponentName(p, c), 0);
            return true;
        } catch (PackageManager.NameNotFoundException x) {
            return false;
        }
    }

    private void preparar() {
        siempre.clear();
        casa.clear();
        siempre.add(getPackageName());
        siempre.addAll(Arrays.asList(ESENCIALES));
        casa.addAll(Arrays.asList("com.miui.home", "com.mi.android.globallauncher", "com.google.android.apps.nexuslauncher", "com.sec.android.app.launcher"));
        for (ResolveInfo r : getPackageManager().queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0)) casa.add(r.activityInfo.packageName);
        TelecomManager t = (TelecomManager) getSystemService(TELECOM_SERVICE);
        if (t != null && t.getDefaultDialerPackage() != null) siempre.add(t.getDefaultDialerPackage());
        InputMethodManager m = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
        if (m != null) for (InputMethodInfo i : m.getEnabledInputMethodList()) siempre.add(i.getPackageName());
        routeInstalada = aRoute().getPackage() != null;
    }

    private boolean permitida(String p, String c) {
        if (p.isEmpty() || casa.contains(p) || siempre.contains(p) || Plan.permitidas(this).contains(p)) return true;
        // Route instalada y las pestañas que se abren desde ella viven dentro de Chrome, en pantallas con estos nombres. El navegador entero no se deja.
        if (p.startsWith("org.chromium.webapk.")) return true;
        return p.equals(CHROME) && (c.contains(".webapps.") || c.contains(".customtabs.") || !routeInstalada);
    }

    /** Sonando o hablando no se tapa nada: el telón queda por encima del aviso de llamada. Para saberlo no hace falta ningún permiso. */
    private boolean enLlamada() {
        AudioManager a = (AudioManager) getSystemService(AUDIO_SERVICE);
        return a != null && a.getMode() != AudioManager.MODE_NORMAL;
    }

    /** Hay plan nuevo, o ha llegado la hora de abrir o de cerrar. */
    void cambio() {
        long ahora = System.currentTimeMillis();
        long p = Plan.proxima(this, ahora);
        reloj.removeCallbacks(toca);
        if (p > 0) reloj.postDelayed(toca, p - ahora + 50);
        mirar();
    }

    private void mirar() {
        long ahora = System.currentTimeMillis();
        long[] t = Plan.tramo(this, ahora);
        if (t == null || enLlamada()) {
            quitar();
            return;
        }
        if (!permitida(paquete, clase)) {
            // Con el móvil bloqueado no hay nada que tapar: al desbloquearlo llega otro aviso.
            KeyguardManager k = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
            if (k == null || !k.isKeyguardLocked()) tapar(t[1]);
            return;
        }
        // Al tapar mandamos la app al fondo y aparece el inicio detrás: eso no es que te hayas ido tú.
        if (casa.contains(paquete) && ahora - aCasa < 1500) return;
        quitar();
    }

    // ---------- el telón ----------
    private void tapar(long fin) {
        hasta = fin;
        if (telon != null) return;
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.OPAQUE);
        if (Build.VERSION.SDK_INT >= 28) lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        telon = hacerTelon();
        ventanas.addView(telon, lp);
        contar();
        aCasa = System.currentTimeMillis();
        performGlobalAction(GLOBAL_ACTION_HOME); // que no siga sonando detrás
    }

    private void quitar() {
        reloj.removeCallbacks(segundero);
        if (telon == null) return;
        ventanas.removeView(telon);
        telon = null;
        queda = null;
    }

    private void contar() {
        if (queda == null) return;
        if (enLlamada()) {
            quitar();
            return;
        }
        long min = (hasta - System.currentTimeMillis() + Plan.MINUTO - 1) / Plan.MINUTO;
        queda.setText(min <= 1 ? "Queda un minuto" : "Quedan " + min + " minutos");
        reloj.postDelayed(segundero, 1000);
    }

    private View hacerTelon() {
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(LinearLayout.VERTICAL);
        v.setGravity(Gravity.CENTER);
        v.setBackgroundColor(Pinta.FONDO);
        v.setPadding(Pinta.dp(this, 28), Pinta.dp(this, 64), Pinta.dp(this, 28), Pinta.dp(this, 48));
        v.setClickable(true);
        TextView t = Pinta.texto(this, "Ahora toca foco", 28, Pinta.CLARO, true);
        t.setGravity(Gravity.CENTER);
        queda = Pinta.texto(this, "", 17, Pinta.GRIS, false);
        queda.setGravity(Gravity.CENTER);
        v.addView(t);
        v.addView(queda, Pinta.debajo(this, 6));
        v.addView(filaDeApps(), Pinta.debajo(this, 40));
        v.addView(Pinta.boton(this, "Volver a Route", true, x -> abrir(aRoute())), Pinta.debajo(this, 40));
        v.addView(Pinta.boton(this, "Ir al inicio", false, x -> quitar()), Pinta.debajo(this, 12));
        v.addView(salida(), Pinta.debajo(this, 24));
        return v;
    }

    /** Lo que sigue abierto, a un toque. */
    private View filaDeApps() {
        LinearLayout f = new LinearLayout(this);
        f.setGravity(Gravity.CENTER);
        PackageManager pm = getPackageManager();
        int n = 0;
        for (String p : Plan.permitidas(this)) {
            Intent i = pm.getLaunchIntentForPackage(p);
            if (i == null || n == 5) continue;
            ImageView m = new ImageView(this);
            try {
                m.setImageDrawable(pm.getApplicationIcon(p));
                m.setContentDescription(pm.getApplicationLabel(pm.getApplicationInfo(p, 0)));
            } catch (PackageManager.NameNotFoundException x) {
                continue;
            }
            m.setOnClickListener(x -> abrir(i));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(Pinta.dp(this, 52), Pinta.dp(this, 52));
            lp.setMargins(Pinta.dp(this, 7), 0, Pinta.dp(this, 7), 0);
            f.addView(m, lp);
            n++;
        }
        return f;
    }

    /** Diez segundos con el dedo puesto: da tiempo a pensárselo y no te deja encerrado. */
    @SuppressLint("ClickableViewAccessibility")
    private View salida() {
        TextView t = Pinta.texto(this, SALIR, 14, Pinta.GRIS, false);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, Pinta.dp(this, 20), 0, Pinta.dp(this, 20));
        int[] faltan = {0};
        Runnable baja = new Runnable() {
            @Override
            public void run() {
                if (telon == null) return; // el foco se ha acabado con el dedo puesto
                faltan[0]--;
                if (faltan[0] <= 0) {
                    Plan.borrar(Vigia.this);
                    cambio();
                    return;
                }
                t.setText("Suelta y sigues con el foco. " + faltan[0]);
                reloj.postDelayed(this, 1000);
            }
        };
        t.setOnTouchListener((v, e) -> {
            int a = e.getActionMasked();
            if (a == MotionEvent.ACTION_DOWN) {
                faltan[0] = 11;
                baja.run();
            } else if (a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_CANCEL) {
                reloj.removeCallbacks(baja);
                t.setText(SALIR);
            }
            return true;
        });
        return t;
    }

    // ---------- abrir ----------
    /** Route, en su propia ventana si está instalada. La dirección va fija en la app: nunca se toma de un enlace. */
    private Intent aRoute() {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(getString(R.string.direccion))).addCategory(Intent.CATEGORY_BROWSABLE);
        for (ResolveInfo r : getPackageManager().queryIntentActivities(i, PackageManager.MATCH_ALL)) {
            if (r.activityInfo.packageName.startsWith("org.chromium.webapk.")) return i.setPackage(r.activityInfo.packageName);
        }
        return i;
    }

    private void abrir(Intent i) {
        try {
            startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (RuntimeException x) {
            // Si el móvil no deja abrirla desde aquí, detrás del telón está el inicio y se abre a mano.
        }
        quitar();
    }
}
