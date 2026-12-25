package de.juliusrmx.daylo;

import java.io.*;
import java.net.URL;
import java.security.*;
import java.security.spec.X509EncodedKeySpec;
import java.util.*;
import javax.net.ssl.HttpsURLConnection;
import static java.nio.charset.StandardCharsets.US_ASCII;

/** Only signed, complete web directories become launch candidates. */
final class DayloUpdates {
    static final String MANIFEST = "daylo-update.txt";
    private static final String BASE = "https://raw.githubusercontent.com/juliusrmx-coder/Gymtracker/main/";
    private static final int LIMIT = 16 * 1024 * 1024;
    interface Source { byte[] read(String file, int limit) throws IOException; }

    private final File root;
    private final int bundled;
    private final PublicKey key;
    final Source source;
    int running;
    File directory;
    private volatile int pending;
    private volatile boolean failed;

    DayloUpdates(File root, int bundled, byte[] der, Source source) throws Exception {
        this.root = root;
        this.running = this.bundled = bundled;
        this.key = KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(der));
        this.source = source;
    }

    static byte[] read(InputStream input, int limit) throws IOException {
        try (InputStream in = input; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[16384];
            for (int n; (n = in.read(buf)) != -1;) {
                if (out.size() + n > limit) throw new IOException("Size limit");
                out.write(buf, 0, n);
            }
            return out.toByteArray();
        }
    }

    static byte[] download(String name, int limit) throws IOException {
        HttpsURLConnection c = (HttpsURLConnection) new URL(BASE + name).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(15000);
        c.setInstanceFollowRedirects(false);
        c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
            return read(c.getInputStream(), limit);
        } finally { c.disconnect(); }
    }

    private static byte[] hex(String s) throws IOException {
        if (!s.matches("[a-f0-9]+") || s.length()%2 != 0) throw new IOException("Encoding");
        byte[] bytes = new byte[s.length()/2];
        for (int i=0; i<bytes.length; i++) bytes[i]=(byte)Integer.parseInt(s.substring(i*2,i*2+2),16);
        return bytes;
    }

    private final class Manifest {
        final int build, minimum;
        final Map<String,byte[]> files = new LinkedHashMap<>();
        Manifest(byte[] raw) throws Exception {
            String[] envelope = new String(raw, US_ASCII).split("\n",2);
            if (envelope.length != 2) throw new IOException("Manifest");
            Signature verifier = Signature.getInstance("SHA256withECDSA");
            verifier.initVerify(key);
            verifier.update(envelope[1].getBytes(US_ASCII));
            if (!verifier.verify(hex(envelope[0]))) throw new SignatureException();
            String[] lines = envelope[1].split("\n");
            if (!lines[0].matches("daylo1 [0-9]+ [0-9]+")) throw new IOException("Format");
            build = Integer.parseInt(lines[0].split(" ")[1]);
            minimum = Integer.parseInt(lines[0].split(" ")[2]);
            for (int i=1;i<lines.length;i++) {
                if (!lines[i].matches("[a-f0-9]{64} [a-zA-Z0-9_-]+\\.(js|css|html|png|svg|webmanifest)"))
                    throw new IOException("File name");
                String name = lines[i].substring(65);
                if (files.put(name, hex(lines[i].substring(0,64))) != null) throw new IOException("Duplicate");
            }
            if (!files.keySet().containsAll(Arrays.asList("index.html","app.js","island.html")))
                throw new IOException("Incomplete");
        }
        void verifyFiles(File dir, boolean fetch) throws Exception {
            int remaining=LIMIT;
            MessageDigest hash=MessageDigest.getInstance("SHA-256");
            for (String name : files.keySet()) {
                File file = new File(dir,name);
                byte[] bytes=fetch ? source.read(name,remaining) : read(new FileInputStream(file),remaining);
                remaining -= bytes.length;
                if (remaining<0 || !MessageDigest.isEqual(hash.digest(bytes),files.get(name)))
                    throw new IOException("Invalid asset");
                if (fetch) write(file,bytes);
            }
        }
    }

    private static void write(File file, byte[] bytes) throws IOException {
        try (FileOutputStream stream=new FileOutputStream(file)) {
            stream.write(bytes);
            stream.getFD().sync();
        }
    }
    private static void discard(File dir) {
        File[] children=dir.listFiles();
        if (children!=null) for (File child:children) child.delete();
        dir.delete();
    }
    private File version(int v) { return new File(root,"v"+v); }
    private File flag(int v,String suffix) { return new File(root,"v"+v+suffix); }

    // Only on a new process. A trial without a ready signal is skipped on restart.
    void start() {
        File[] dirs = root.listFiles(f -> f.isDirectory() && f.getName().matches("v[0-9]{1,9}"));
        if (dirs==null) return;
        Arrays.sort(dirs,(a,b)->Integer.compare(number(b),number(a)));
        for (File dir:dirs) {
            int v=number(dir);
            if (v<=bundled) continue;
            try {
                if (!flag(v,".ok").exists() && !flag(v,".trial").createNewFile()) {
                    failed=true;
                    continue;
                }
                Manifest m=new Manifest(read(new FileInputStream(new File(dir,MANIFEST)),32768));
                if (m.build!=v || m.minimum>bundled) throw new IOException("Incompatible");
                m.verifyFiles(dir,false);
                directory=dir;
                running=v;
                break;
            } catch (Exception invalid) { failed=true; }
        }
    }
    private int number(File dir) { return Integer.parseInt(dir.getName().substring(1)); }

    void ready() {
        if (directory!=null) flag(running,".trial").renameTo(flag(running,".ok"));
    }

    boolean hasPending() { return pending>running; }

    String check() throws Exception {
        if (pending>running) return "Alpha "+pending+" ist bereit. App ganz schließen und neu öffnen.";
        byte[] raw=source.read(MANIFEST,32768);
        Manifest m=new Manifest(raw);
        if (m.minimum>bundled) return "Für dieses Update ist eine neue APK nötig.";
        if (m.build<running) return "Der Update-Kanal hat noch einen älteren Stand.";
        if (m.build==running) return "Du bist auf dem neuesten Stand.";
        if (version(m.build).exists() || failed && flag(m.build,".trial").exists())
            return "Update konnte nicht starten. Die vorherige Version bleibt aktiv.";
        if (!root.isDirectory() && !root.mkdirs()) throw new IOException("Storage");
        File temp=new File(root,"staging");
        discard(temp);
        if (!temp.mkdir()) throw new IOException("Storage");
        try {
            m.verifyFiles(temp,true);
            write(new File(temp,MANIFEST),raw);
            if (!temp.renameTo(version(m.build))) throw new IOException("Install");
            pending=m.build;
        } finally { discard(temp); }
        File[] old=root.listFiles(f->f.getName().matches("v[0-9]{1,9}"));
        if (old!=null) for (File f:old) {
            int v=number(f);
            if (v<running) {
                discard(f);
                flag(v,".ok").delete();
                flag(v,".trial").delete();
            }
        }
        return "Alpha "+pending+" ist bereit. App ganz schließen und neu öffnen.";
    }
}
