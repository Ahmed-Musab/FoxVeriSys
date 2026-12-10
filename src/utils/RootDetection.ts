import JailMonkey from 'jail-monkey';
import { useEffect } from 'react';
import { Alert, NativeModules, Platform } from 'react-native';
import { isEmulator } from 'react-native-device-info';
import RNExitApp from 'react-native-exit-app';

const { RootCheckModule, FileCheckModule } = NativeModules;

export const ROOT_DETECTION_PATH = [
    '/data/adb/magisk',
    '/data/adb/zygisk',
    '/data/adb/su',
    '/system/lib/libzygisk.so',
    '/system/lib64/libzygisk.so',
    '/sbin/.magisk/',
    '/dev/.magisk/',
    '/cache/magisk.log',

    '/system/app/Superuser.apk',

    '/system/bin/su',
    '/system/xbin/su',
    '/system/sbin/su',
    '/sbin/su',
    '/vendor/bin/su',
    '/data/local/su',
    '/data/local/bin/su',
    '/data/local/xbin/su',
    '/system/sd/xbin/su',
    '/system/bin/failsafe/su',
    '/su/bin/su',
    '/system/usr/we-need-root/su',
    '/cache/su',

    '/system/xbin/busybox',
    '/system/bin/busybox',
    '/system/sbin/busybox',
    '/vendor/bin/busybox',
    '/data/local/xbin/busybox',
    '/data/local/bin/busybox',

    '/data/local/tmp/frida-server',
    '/data/local/tmp/re.frida.server',
    '/system/lib/libfrida-gadget.so',
    '/system/lib64/libfrida-gadget.so',
    '/system/xbin/frida-server',
    '/system/bin/frida-server',

    '/system/framework/XposedBridge.jar',
    '/system/lib/libxposed_art.so',
    '/system/lib64/libxposed_art.so',
    '/system/xbin/daemonsu',
    '/system/xbin/supolicy',
    '/system/bin/daemonsu',
    '/data/data/de.robv.android.xposed.installer',
    '/data/app/de.robv.android.xposed.installer',

    '/usr/libexec/substrate',
    '/Library/MobileSubstrate/MobileSubstrate.dylib',
    '/usr/lib/substitute-inserter.dylib',
    '/usr/lib/libhooker.dylib',
    '/etc/apt',
    '/bin/bash',
    '/usr/sbin/sshd',
    '/private/var/lib/apt/',
    '/Applications/Cydia.app',
    '/Applications/FakeCarrier.app',
    '/Applications/Icy.app',
    '/Applications/IntelliScreen.app',
    '/Applications/SBSettings.app',
    '/Applications/RockApp.app',
];


const checkForZygiskFiles = async () => {
    try {
        const results = await Promise.all(
            ROOT_DETECTION_PATH.map((path) => FileCheckModule.doesFileExist(path))
        );
        return results.some((result) => result === true);
    } catch (error) {
        console.error('Error checking for Zygisk files:', error);
        return false;
    }
};


export const checkDeviceSecurity = async () => {
    try {
        const isCustomJailBroken =
            Platform.OS === 'android'
                ? await RootCheckModule.isDeviceRooted()
                : false;

        const zygiskDetected =
            Platform.OS === 'android'
                ? await checkForZygiskFiles()
                : false;

        const jailMonkeyRoot = JailMonkey.isJailBroken();
        const isOnExternalStorage = JailMonkey.isOnExternalStorage();
        const emulatorCheck = await isEmulator();

        // 🔒 High-confidence checks ONLY
        const highRiskRootDetected =
            jailMonkeyRoot || isCustomJailBroken || zygiskDetected || emulatorCheck || isOnExternalStorage;

        // // ⚠️ Low-confidence (log only)
        // const lowRiskSignals = {
        //     trustFall: JailMonkey.trustFall(),
        //     mockLocation: JailMonkey.canMockLocation(),
        //     onExternalStorage: JailMonkey.isOnExternalStorage(),
        //     emulator: emulatorCheck,
        // };

        // console.log('🔐 Security Check:', {
        //     highRiskRootDetected,
        //     isCustomJailBroken,
        //     jailMonkeyRoot,
        //     zygiskDetected,
        //     lowRiskSignals,
        // });

        if (!__DEV__ && highRiskRootDetected) {
            Alert.alert(
                'Security Warning',
                'This device appears to be rooted or compromised.',
                [
                    {
                        text: 'OK',
                        onPress: () => RNExitApp.exitApp(),
                    },
                ],
                { cancelable: false }
            );
        }
    } catch (error) {
        console.error('Error in security check:', error);
    }
};

