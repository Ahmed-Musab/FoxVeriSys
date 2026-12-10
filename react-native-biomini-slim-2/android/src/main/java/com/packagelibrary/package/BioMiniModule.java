package com.biomini.adnan;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Promise;
import android.content.Context;
import com.facebook.react.bridge.LifecycleEventListener;
import android.content.IntentFilter;
import android.hardware.usb.UsbManager;
import android.hardware.usb.UsbDevice;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Intent;
import android.util.Log;
import java.util.HashMap;
import java.util.Iterator;
import com.facebook.react.bridge.WritableNativeArray;
import com.facebook.react.bridge.WritableNativeMap;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.bridge.WritableArray;
import com.biominiseries.BioMiniFactory;
import com.biominiseries.IBioMiniDevice;
import com.biominiseries.CaptureResponder;
import com.biominiseries.util.Logger;
import android.os.SystemClock;
import androidx.viewpager2.widget.ViewPager2;
import com.facebook.react.bridge.Arguments;
import android.graphics.Bitmap;
import java.util.Map;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import com.facebook.react.modules.core.DeviceEventManagerModule;
import android.content.pm.PackageManager;
import android.os.Build;
import com.google.mlkit.vision.common.InputImage;
import android.net.Uri;
import androidx.annotation.NonNull;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.Text.Element;
import com.google.mlkit.vision.text.Text.Line;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.TextRecognizerOptionsInterface;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.io.IOException;
import java.io.File;
import java.util.regex.*;




public class BioMiniModule extends ReactContextBaseJavaModule implements LifecycleEventListener {
    private static final String ACTION_USB_PERMISSION = "com.android.example.USB_PERMISSION";
    private static final String TAG = "BioMini";
    private UsbManager mUsbManager;
    private PendingIntent mPermissionIntent;
    private UsbDevice mUsbDevice;
    private IBioMiniDevice mCurrentDevice;
    private BioMiniFactory mBioMiniFactory;
    private final ReactApplicationContext reactContext;
    private ViewPager2 mViewPager;
    private Context mContext;
    private IBioMiniDevice.TemplateData mTemplateData;
    private IBioMiniDevice.CaptureOption mCaptureOption = new IBioMiniDevice.CaptureOption();
    private TextRecognizer textRecognizer;
    private boolean shouldGroupRecognizedTextInBlocks;
    private boolean showLanguageTag;
    private boolean showConfidence;


    public BioMiniModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
        this.mContext = reactContext; 
        this.mUsbManager = (UsbManager) reactContext.getSystemService(Context.USB_SERVICE);
        this.mPermissionIntent = PendingIntent.getBroadcast(
                reactContext,
                0,
                new Intent(ACTION_USB_PERMISSION),
                PendingIntent.FLAG_IMMUTABLE
        );
        // this.textRecognizer = TextRecognition.getClient(TextRecognizerOptionsInterface.DEFAULT_OPTIONS);
        TextRecognitionProcessor();
        if(javaHasUsbHostFeature()){
            registerUSBReceiver();
            // registerUSBPermissionReceiver();
            initUsbListener();
        }
    }
  

    public void TextRecognitionProcessor() {
        // Retrieve preferences directly from PreferenceUtils
        shouldGroupRecognizedTextInBlocks = false;
        showLanguageTag = false;
        showConfidence = false;
        // shouldGroupRecognizedTextInBlocks = PreferenceUtils.shouldGroupRecognizedTextInBlocks(mContext);
        // showLanguageTag = PreferenceUtils.showLanguageTag(mContext);
        // showConfidence = PreferenceUtils.shouldShowTextConfidence(mContext);

        // Initialize the TextRecognizer with the default options
        textRecognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
    }

    @Override
    public String getName() {
        return "BioMiniModule";
    }

    @Override
    public void onHostResume() {
        // App is in the foreground
    }

    @Override
    public void onHostPause() {
        // App goes to the background
    }

    @ReactMethod
    public void abortCapturing(Promise promise) {
        try {
            // Your provided native code logic
            int result = mCurrentDevice.abortCapturing();
            int nRetryCount = 0;

            // Check if capture was aborted
            if (result == 0) {
                // Aborting was successful
                if (mCaptureOption.captureFuntion != IBioMiniDevice.CaptureFuntion.NONE) {
                    // setLogInTextView(mCaptureOption.captureFuntion.name() + " is aborted.");
                }
                mCaptureOption.captureFuntion = IBioMiniDevice.CaptureFuntion.NONE;

                // Resolve the promise with true for success
                promise.resolve(true);
            } else {
                // Abort capturing failed, return false
                promise.resolve(false);
            }
        } catch (Exception e) {
            // If an error occurs, reject the promise with an error message
            promise.reject("ERROR_ABORTING", e);
        }
    }

    @ReactMethod
    public void recognizeText(String uriString, Promise promise) {
        Uri imageUri = Uri.parse(uriString);

        try {
            InputImage image = InputImage.fromFilePath(reactContext, imageUri);
            textRecognizer.process(image)
                .addOnSuccessListener(result -> {
                    WritableArray textBlocksArray = new WritableNativeArray();
                    
                    // Loop through each TextBlock and add its text to the array
                    for (Text.TextBlock block : result.getTextBlocks()) {
                        WritableMap blockData = new WritableNativeMap();
                        blockData.putString("text", block.getText());
                        textBlocksArray.pushMap(blockData);
                    }
                    clearCache();
                    promise.resolve(textBlocksArray);  // Return the array to JavaScript
                })
                .addOnFailureListener(e -> {
                    Log.e("TextRecognizerModule", "Text recognition failed: " + e.getMessage());
                    promise.reject("TextRecognitionError", e.getMessage());
                });
        } catch (IOException e) {
            Log.e("TextRecognizerModule", "Failed to load image: " + e.getMessage());
            promise.reject("ImageLoadError", e.getMessage());
        }
    }
    @ReactMethod
    public void extractCnicData(String uriString, Promise promise) {
        Uri imageUri = Uri.parse(uriString);

        try {
            InputImage image = InputImage.fromFilePath(reactContext, imageUri);
            textRecognizer.process(image)
                .addOnSuccessListener(result -> {
                    WritableMap extractedData = new WritableNativeMap();

                    // Prepare regex patterns
                    Pattern idNumberPattern = Pattern.compile("\\d{5}-\\d{7}-\\d");
                    Pattern datePattern = Pattern.compile("\\d{2}\\.\\d{2}\\.\\d{4}");

                    String name = "";
                    String fatherName = "";
                    String idNumber = "";
                    String dateOfBirth = "";
                    String dateOfIssue = "";
                    String dateOfExpiry = "";

                    // Process each text block
                    for (Text.TextBlock block : result.getTextBlocks()) {
                        String blockText = block.getText();

                        // Check for Name
                        if (blockText.contains("Name")) {
                            name = blockText.replace("Name", "").trim();
                        }

                        // Check for Father's Name
                        if (blockText.contains("Father Name")) {
                            fatherName = blockText.replace("Father Name", "").trim();
                        }

                        // Check for ID Number
                        Matcher idMatcher = idNumberPattern.matcher(blockText);
                        if (idMatcher.find()) {
                            idNumber = idMatcher.group();
                        }

                        // Check for Dates
                        Matcher dateMatcher = datePattern.matcher(blockText);
                        while (dateMatcher.find()) {
                            String date = dateMatcher.group();
                            if (blockText.contains("Date of Birth")) {
                                dateOfBirth = date;
                            } else if (blockText.contains("Date of issue")) {
                                dateOfIssue = date;
                            } else if (blockText.contains("Date of Expiry")) {
                                dateOfExpiry = date;
                            }
                        }
                    }

                    // Add extracted data to the map
                    extractedData.putString("name", name);
                    extractedData.putString("fatherName", fatherName);
                    extractedData.putString("idNumber", idNumber);
                    extractedData.putString("dateOfBirth", dateOfBirth);
                    extractedData.putString("dateOfIssue", dateOfIssue);
                    extractedData.putString("dateOfExpiry", dateOfExpiry);

                    promise.resolve(extractedData); // Return extracted data to JavaScript
                })
                .addOnFailureListener(e -> {
                    Log.e("TextRecognizerModule", "Text recognition failed: " + e.getMessage());
                    promise.reject("TextRecognitionError", e.getMessage());
                });
        } catch (IOException e) {
            Log.e("TextRecognizerModule", "Failed to load image: " + e.getMessage());
            promise.reject("ImageLoadError", e.getMessage());
        }
    }
    private void registerUSBReceiver() {
    BroadcastReceiver usbReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String action = intent.getAction();
            if (UsbManager.ACTION_USB_DEVICE_ATTACHED.equals(action)) {
                mUsbDevice = null;
                mCurrentDevice = null;
                sendEvent("USBConnected", "USB device connected");
            } else if (UsbManager.ACTION_USB_DEVICE_DETACHED.equals(action)) {
                sendEvent("USBDisconnected", "USB device disconnected");
            }
        }
    };

    IntentFilter filter = new IntentFilter();
    filter.addAction(UsbManager.ACTION_USB_DEVICE_ATTACHED);
    filter.addAction(UsbManager.ACTION_USB_DEVICE_DETACHED);

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            reactContext.registerReceiver(usbReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            reactContext.registerReceiver(usbReceiver, filter);
        }
    }

    @ReactMethod
    public void hasUsbHostFeature(Promise promise) {
        boolean response = mContext.getPackageManager().hasSystemFeature(PackageManager.FEATURE_USB_HOST);
        promise.resolve(response);
    }
    public boolean javaHasUsbHostFeature() {
        return mContext.getPackageManager().hasSystemFeature(PackageManager.FEATURE_USB_HOST);
    }

    // Method to get the name of the current USB device
    @ReactMethod
    public void getCurrentDeviceName(Promise promise) {
        if (mCurrentDevice != null && mCurrentDevice.getDeviceInfo() != null) {
            // String deviceName = mCurrentDevice.getDeviceInfo().deviceName;
            String deviceName = mCurrentDevice.getDeviceInfo().deviceName;
            if (deviceName != null) {
                // Resolve the promise with the device name
                promise.resolve(deviceName);
            } else {
                // If the device name is null, reject the promise
                promise.reject("DEVICE_NAME_NULL", "null");
            }
        } else {
            // If no device is connected, reject the promise
            promise.resolve("null");
        }
    }

    // Call this method to request permission for the USB device
    private void requestUsbPermission(UsbDevice device) {
        PendingIntent permissionIntent = PendingIntent.getBroadcast(reactContext, 0, new Intent(ACTION_USB_PERMISSION), 0);
        UsbManager usbManager = (UsbManager) reactContext.getSystemService(Context.USB_SERVICE);
        usbManager.requestPermission(device, permissionIntent);
    }

    // This method sends events to the React Native side
    private void sendEvent(String eventName, String eventData) {
        WritableMap params = Arguments.createMap();
        params.putString("message", eventData);

        reactContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                .emit(eventName, params);
    }

    public void clearCache() {
    try {
        File cacheDir = mContext.getCacheDir();
        if (cacheDir.isDirectory()) {
            for (File child : cacheDir.listFiles()) {
                child.delete();
            }
        }
    } catch (Exception e) {
        Log.e("CacheClearError", "Failed to clear cache: " + e.getMessage());
    }
    }

    @Override
    public void onHostDestroy() {
        try {
            
            // Ensure the device stops capturing before cleanup
            if (mCurrentDevice != null && mCurrentDevice.isCapturing()) {
                doAbortCapture();
                while (mCurrentDevice.isCapturing()) {
                    SystemClock.sleep(10); // Wait for the capture to stop
                }
            }

            // Cleanup BioMiniFactory and remove the USB device
            if (mBioMiniFactory != null) {
                if (mUsbDevice != null) {
                    mBioMiniFactory.removeDevice(mUsbDevice);
                }
                mBioMiniFactory.close();
            }

            // Unregister broadcast receiver to prevent memory leaks
            mContext.unregisterReceiver(mUsbReceiver);
            
            // Clear device references
            mUsbDevice = null;
            mCurrentDevice = null;
            clearCache();
        } catch (Exception e) {
            Logger.e("Error during cleanup on destroy: " + e.getMessage());
        }
    }

    @ReactMethod
    public void getDeviceSerialNumber(Promise promise) {
        try {
            if (mCurrentDevice != null && mCurrentDevice.getDeviceInfo() != null) {
                String serialNumber = mCurrentDevice.getDeviceInfo().deviceSN;
                if (serialNumber != null && !serialNumber.isEmpty()) {
                    promise.resolve(serialNumber);
                } else {
                    promise.reject("SERIAL_NUMBER_NULL", "Serial number not available");
                }
            } else {
                promise.reject("NO_DEVICE", "Device not initialized or connected");
            }
        } catch (Exception e) {
            promise.reject("ERROR_GETTING_SERIAL", e.getMessage());
        }
    }



    // Inside your existing BioMiniModule class

    @ReactMethod
    public void doSingleCapture(Promise promise) {
        // Logger.d("START!");

        // Reset template data
        mTemplateData = null;
        // Set capture options
        mCaptureOption.captureFuntion = IBioMiniDevice.CaptureFuntion.CAPTURE_SINGLE;
        mCaptureOption.extractParam.captureTemplate = true;
        mCaptureOption.extractParam.maxTemplateSize = IBioMiniDevice.MaxTemplateSize.MAX_TEMPLATE_1024;
        mCaptureOption.frameRate = IBioMiniDevice.FrameRate.LOW;
        // Logger.d("START!");

        if (mCurrentDevice != null) {
            // Setting the template type to ISO19794_2 directly after capturing
            int tmp_type = IBioMiniDevice.TemplateType.ISO19794_2.value();
            mCurrentDevice.setParameter(new IBioMiniDevice.Parameter(IBioMiniDevice.ParameterType.TEMPLATE_TYPE, tmp_type));
        }

        if (mCurrentDevice != null) {
            try{
                boolean result = mCurrentDevice.captureSingle(
                    mCaptureOption,
                    new CaptureResponder() {
                        @Override
                        public boolean onCaptureEx(Object context, IBioMiniDevice.CaptureOption option, final Bitmap capturedImage, IBioMiniDevice.TemplateData capturedTemplate, IBioMiniDevice.FingerState fingerState) {

                            // Logger.d("START! : " + mCaptureOption.captureFuntion.toString());

                            if (capturedTemplate != null) {
                                // Logger.d("TemplateData is not null!");
                                mTemplateData = capturedTemplate;

                                // // Convert template data to Base64 string
                                // String base64Template = encodeToBase64(mTemplateData.data);
                                // // Logger.d("Fingerprint Template Base64: " + base64Template);
                                // Log.d("BioMini", base64Template);

                                // Create a WritableMap to send both template and base64 to React Native
                                WritableMap resultMap = Arguments.createMap();
                                resultMap.putString("template", encodeToBase64(mTemplateData.data));  // Template as Base64

                                ByteArrayOutputStream byteArrayOutputStream = new ByteArrayOutputStream();
                                capturedImage.compress(Bitmap.CompressFormat.PNG, 100, byteArrayOutputStream);
                                byte[] byteArray = byteArrayOutputStream.toByteArray();
                                String encodedImage = Base64.encodeToString(byteArray, Base64.DEFAULT);

                                // Make sure to add the correct data URI prefix for Base64 images
                                String base64Image = "data:image/png;base64," + encodedImage;
                                resultMap.putString("image", base64Image);
                                

                                // Resolve the promise with the resultMap
                                promise.resolve(resultMap);
                            } else {
                                // Reject the promise if no template was captured
                                promise.reject("TEMPLATE_ERROR", "No template data captured");
                            }

                            return super.onCaptureEx(context, option, capturedImage, capturedTemplate, fingerState);
                        }
                         @Override
                        public void onCaptureError(Object context, int errorCode, String error) {
                            // Use if-else statements instead of switch for error handling
                            if(!isUsbDeviceConnected()){
                                promise.reject("DEVICE_NOT_CONNECTED", "Biomini Device not connected");
                                return;
                            }
                            if (errorCode == IBioMiniDevice.ErrorCode.CTRL_ERR_IS_CAPTURING.value()) {
                                promise.reject("CAPTURE_IN_PROGRESS", "Another capture is in progress. Please abort it first.");
                            } else if (errorCode == IBioMiniDevice.ErrorCode.CTRL_ERR_CAPTURE_ABORTED.value()) {
                                promise.reject("CAPTURE_ABORTED", "Capture was aborted. Please try again.");
                            } else if (errorCode == IBioMiniDevice.ErrorCode.CTRL_ERR_FAKE_FINGER.value()) {
                                if (mCurrentDevice != null && mCurrentDevice.getLfdLevel() > 0) {
                                    // Logger.d("LFD SCORE: " + mCurrentDevice.getLfdScoreFromCapture());
                                }
                                promise.reject("FAKE_FINGER_DETECTED", "Fake finger detected.");
                            } else {
                                promise.reject("CAPTURE_ERROR", "Capture failed: " + error);
                            }
                        }
                    },
                    true
                );
            }
            catch (Exception e) {
            //    if (!result) {
            //         promise.reject("CAPTURE_FAILED", "Failed to start capture");
            //    }
                promise.reject("ERROR_CREATING_DEVICE", e.getMessage());
            }
            // If the capture did not start successfully, reject the promise
           
        } else {
            // If no device is connected, reject the promise
            promise.reject("NO_DEVICE", "No device connected");
        }
    }

    // Helper function to convert byte array to Base64
    private String encodeToBase64(byte[] data) {
        return android.util.Base64.encodeToString(data, android.util.Base64.NO_WRAP);
    }

    @ReactMethod
    public void createBioMiniDevice(Promise promise) {
        // Logger.d("START!");

        if (mUsbDevice == null) {
            promise.reject("DEVICE_NOT_CONNECTED", "Biomini Device not connected");
            return;
        }

        try {
            if (mBioMiniFactory != null) {
                mBioMiniFactory.close();
            }

            mBioMiniFactory = new BioMiniFactory(mContext, mUsbManager) {
                @Override
                public void onDeviceChange(DeviceChangeEvent event, Object dev) {
                    // Logger.d("onDeviceChange: " + event);
                }
            };

            boolean result = mBioMiniFactory.addDevice(mUsbDevice);

            if (result) {
                mCurrentDevice = mBioMiniFactory.getDevice(0);
                if (mCurrentDevice != null) {
                    HashMap<String, String> deviceInfoMap = new HashMap<>();
                    deviceInfoMap.put("deviceName", mCurrentDevice.getDeviceInfo().deviceName);
                    deviceInfoMap.put("deviceSN", mCurrentDevice.getDeviceInfo().deviceSN);
                    deviceInfoMap.put("versionFW", mCurrentDevice.getDeviceInfo().versionFW);
                    deviceInfoMap.put("sdkVersionInfo", mBioMiniFactory.getSdkVersionInfo());

                    WritableMap writableMap = Arguments.createMap();
                    for (Map.Entry<String, String> entry : deviceInfoMap.entrySet()) {
                        writableMap.putString(entry.getKey(), entry.getValue());
                    }

                    promise.resolve(writableMap);
                } else {
                    promise.reject("DEVICE_NOT_FOUND", "Current device not found");
                }
            } else {
                promise.reject("DEVICE_ADDITION_FAILED", "Failed to add device");
            }
        } catch (Exception e) {
            promise.reject("ERROR_CREATING_DEVICE", e.getMessage());
        }
    }

    // @ReactMethod
    // public void initUsbListener() {
    //     // Logger.d("Starting USB listener!");
    //     IntentFilter permissionFilter = new IntentFilter(ACTION_USB_PERMISSION);
    //     reactContext.registerReceiver(mUsbReceiver, permissionFilter);
    //     IntentFilter attachFilter = new IntentFilter(UsbManager.ACTION_USB_DEVICE_ATTACHED);
    //     reactContext.registerReceiver(mUsbReceiver, attachFilter);
    //     IntentFilter detachFilter = new IntentFilter(UsbManager.ACTION_USB_DEVICE_DETACHED);
    //     reactContext.registerReceiver(mUsbReceiver, detachFilter);
    // }
    @ReactMethod
    public void initUsbListener() {
        // Logger.d("Starting USB listener!");

        IntentFilter permissionFilter = new IntentFilter(ACTION_USB_PERMISSION);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            reactContext.registerReceiver(mUsbReceiver, permissionFilter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            reactContext.registerReceiver(mUsbReceiver, permissionFilter);
        }

        IntentFilter attachFilter = new IntentFilter(UsbManager.ACTION_USB_DEVICE_ATTACHED);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            reactContext.registerReceiver(mUsbReceiver, attachFilter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            reactContext.registerReceiver(mUsbReceiver, attachFilter);
        }

        IntentFilter detachFilter = new IntentFilter(UsbManager.ACTION_USB_DEVICE_DETACHED);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            reactContext.registerReceiver(mUsbReceiver, detachFilter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            reactContext.registerReceiver(mUsbReceiver, detachFilter);
        }
    }

    @ReactMethod
    public boolean isUsbDeviceConnected() {
        HashMap<String, UsbDevice> deviceList = mUsbManager.getDeviceList();
        return !deviceList.isEmpty(); // Returns true if there are connected devices
    }

    @ReactMethod
    public void requestPermissionUsb(final Promise promise) {
        if (promise == null) {
            Log.e(TAG, "Promise object is null");
            return;
        }

        if(isUsbDeviceConnected()){
            HashMap<String, UsbDevice> deviceList = mUsbManager.getDeviceList();
            if (deviceList.isEmpty()) {
                promise.reject("NoDeviceFound", "No USB devices found");
                return;
            }

            Iterator<UsbDevice> deviceIterator = deviceList.values().iterator();
            if (deviceIterator.hasNext()) {
                mUsbDevice = deviceIterator.next();
                mUsbManager.requestPermission(mUsbDevice, mPermissionIntent);
                promise.resolve(true);
            } else {
                promise.reject("DeviceError", "Failed to find a suitable USB device");
            }
        }
    }


    @ReactMethod
    public void removeDevice(Promise promise) {
        try {
            if (mCurrentDevice != null && mCurrentDevice.isCapturing()) {
                doAbortCapture();
                while (mCurrentDevice.isCapturing()) {
                    SystemClock.sleep(10);
                }
            }

            if (mBioMiniFactory != null) {
                if (mUsbDevice != null) {
                    mBioMiniFactory.removeDevice(mUsbDevice);
                }
                mBioMiniFactory.close();
                mContext.unregisterReceiver(mUsbReceiver);
                mUsbDevice = null;
                mCurrentDevice = null;
            }

            promise.resolve("Success: Device Removed");
        } catch (Exception e) {
            promise.reject("Error", e.getMessage());
        }
    }

    private void removeDevice() {
        if (mCurrentDevice != null) {
            // Logger.d("Device disconnected.");
            mCurrentDevice = null;
        }
    }

    private void doAbortCapture() {
        if (mCurrentDevice != null) {
            // Logger.d("Aborting capture...");
            // mCurrentDevice.abort();
        }
    }

    private final BroadcastReceiver mUsbReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String action = intent.getAction();
            switch (action) {
                case ACTION_USB_PERMISSION:
                    // Logger.d("ACTION_USB_PERMISSION");
                    boolean hasUsbPermission = intent.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false);
                    if (hasUsbPermission && mUsbDevice != null) {
                        // Logger.d(mUsbDevice.getDeviceName() + " acquired USB permission.");
                    } else {
                        // Logger.d("USB permission is not granted!");
                    }
                    break;
                case UsbManager.ACTION_USB_DEVICE_ATTACHED:
                    // Logger.d("ACTION_USB_DEVICE_ATTACHED");
                    addDeviceToUsbDeviceList();
                    break;
                case UsbManager.ACTION_USB_DEVICE_DETACHED:
                    // Logger.d("ACTION_USB_DEVICE_DETACHED");
                    removeDevice();
                    break;
                default:
                    break;
            }
        }
    };

    private void addDeviceToUsbDeviceList() {
        // Logger.d("Adding device to USB device list...");
    }
}
