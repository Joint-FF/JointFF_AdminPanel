package com.jointff.familywelfare;

import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

/**
 * Sends a file (the receipt image) straight to WhatsApp, opening the chat of the given
 * number when WhatsApp knows it. Tries WhatsApp, then WhatsApp Business. Rejects with
 * "not installed" when neither is on the phone, so the page can fall back to the share sheet.
 *
 * JS: WhatsAppShare.shareFile({ file: "file:///…/receipt.png", mime: "image/png", phone: "923001112233" })
 */
@CapacitorPlugin(name = "WhatsAppShare")
public class WhatsAppSharePlugin extends Plugin {

    private static final String[] PACKAGES = { "com.whatsapp", "com.whatsapp.w4b" };

    @PluginMethod
    public void shareFile(PluginCall call) {
        String file = call.getString("file");
        String mime = call.getString("mime", "image/*");
        String phone = call.getString("phone", "");
        if (file == null || file.isEmpty()) {
            call.reject("file is required");
            return;
        }

        Uri uri;
        try {
            uri = FileProvider.getUriForFile(
                getActivity(),
                getContext().getPackageName() + ".fileprovider",
                new File(Uri.parse(file).getPath())
            );
        } catch (IllegalArgumentException e) {
            call.reject("File is not shareable", e);
            return;
        }

        String digits = phone == null ? "" : phone.replaceAll("\\D", "");
        for (String pkg : PACKAGES) {
            Intent intent = new Intent(Intent.ACTION_SEND);
            intent.setPackage(pkg);
            intent.setType(mime);
            intent.putExtra(Intent.EXTRA_STREAM, uri);
            intent.setClipData(ClipData.newRawUri("", uri));
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            // Opens this number's chat directly; without it WhatsApp asks whom to send to.
            if (!digits.isEmpty()) intent.putExtra("jid", digits + "@s.whatsapp.net");
            try {
                getActivity().startActivity(intent);
                JSObject ret = new JSObject();
                ret.put("app", pkg);
                call.resolve(ret);
                return;
            } catch (ActivityNotFoundException ignored) {
                // try the next WhatsApp app
            }
        }
        call.reject("not installed");
    }
}
