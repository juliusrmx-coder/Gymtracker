package de.juliusrmx.daylo;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(DayloExport.class);
        super.onCreate(state);
    }
}
