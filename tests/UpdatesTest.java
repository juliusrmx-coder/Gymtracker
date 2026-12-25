package de.juliusrmx.daylo;

import java.io.*;
import java.nio.file.*;
import java.util.*;

public class UpdatesTest {
    static File root;
    static byte[] key;
    static byte[] local(String name,int limit) throws IOException {
        return DayloUpdates.read(new FileInputStream(name),limit);
    }
    static DayloUpdates launch(DayloUpdates.Source source) throws Exception {
        DayloUpdates u=new DayloUpdates(root,9,key,source);
        u.start();
        return u;
    }
    static void expect(boolean ok) {
        if (!ok) throw new AssertionError();
    }
    static void reject(DayloUpdates.Source source) throws Exception {
        try {
            launch(source).check();
            throw new AssertionError();
        } catch (IOException | java.security.GeneralSecurityException expected) {}
        expect(!new File(root,"v10").exists());
    }
    public static void main(String[] args) throws Exception {
        root=Files.createTempDirectory("daylo-test").toFile();
        key=Base64.getDecoder().decode(Files.readString(Path.of("native/updates.pub"))
            .replaceAll("-----.*-----","").replaceAll("\\s",""));
        // Simulate an older built-in web version with the same native capabilities.
        String manifest=Files.readString(Path.of("daylo-update.txt"));
        int build=Integer.parseInt(manifest.split("\n")[1].split(" ")[1]);
        DayloUpdates installed=new DayloUpdates(root,build,key,UpdatesTest::local);
        expect(installed.check().contains("neuesten"));
        if(args.length>0){
            DayloUpdates live=new DayloUpdates(root,build,key,DayloUpdates::download);
            System.out.println(live.check());
        }
        reject((name,limit)->{
            byte[] raw=local(name,limit);
            if(name.equals(DayloUpdates.MANIFEST))raw[1]=raw[1]=='0'?(byte)'1':(byte)'0';
            return raw;
        });
        if(build!=10)return;
        // A temporary test key signs releases with a higher web build.
        java.security.KeyPairGenerator gen=java.security.KeyPairGenerator.getInstance("EC");
        gen.initialize(256);
        java.security.KeyPair pair=gen.generateKeyPair();
        key=pair.getPublic().getEncoded();
        DayloUpdates.Source v10=release(manifest,10,pair);
        DayloUpdates.Source v11=release(manifest,11,pair);
        reject((name,limit)->{
            if(name.equals("daylo.js"))throw new IOException("Interrupted");
            return v10.read(name,limit);
        });
        reject((name,limit)->name.equals("app.js")?new byte[]{42}:v10.read(name,limit));
        DayloUpdates first=launch(v10);
        first.check();
        expect(first.running==9 && first.hasPending());
        DayloUpdates trial=launch(v11);
        expect(trial.running==10);
        trial.ready();
        trial.check();
        expect(launch(v11).running==11);
        DayloUpdates rollback=launch(v11);
        expect(rollback.running==10 && rollback.check().contains("vorherige"));
        Files.writeString(new File(rollback.directory,"index.html").toPath(),"damaged");
        expect(launch(v11).running==9);
        System.out.println("PASS: signature, hash, interruption, staged launch, rollback and offline fallback");
    }
    static DayloUpdates.Source release(String manifest,int version,java.security.KeyPair pair) throws Exception {
        String body=manifest.substring(manifest.indexOf('\n')+1).replace("daylo1 10 10","daylo1 "+version+" 9");
        java.security.Signature signer=java.security.Signature.getInstance("SHA256withECDSA");
        signer.initSign(pair.getPrivate());
        signer.update(body.getBytes());
        byte[] raw=(HexFormat.of().formatHex(signer.sign())+"\n"+body).getBytes();
        return (name,limit)->name.equals(DayloUpdates.MANIFEST)?raw:local(name,limit);
    }
}
