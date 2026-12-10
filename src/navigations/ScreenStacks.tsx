import React, { useEffect, useRef, useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DrawerNavigator from './DrawerNavigator';
import ResponseForm from '../screens/response_form/ResponseForm';
import Login from '../screens/login/Login';
import WebViewScreen from '../components/WebView';
import { getTokenSecure, showAndroidToast } from '../utils/Constants';
import BiominiSlim2 from 'react-native-biomini-slim-2';

const Stack = createNativeStackNavigator();

const ScreenStacks = () => {
  const usbConnectedListener = useRef<any>(null);
  const usbDisconnectedListener = useRef<any>(null);
  const [isLogin, setIsLogin] = useState<boolean | null>(null);

  const initusb = async () => {
    try {
      await BiominiSlim2.requestPermissionUsb();
    } catch (er: any) {
      showAndroidToast(er?.message);
    }
  };

  useEffect(() => {
    registerUSB();
  }, []);


  const registerUSB = async () => {
    try {
      const res = await BiominiSlim2.hasUSBOTG();
      if (!res) {
        showAndroidToast("USB OTG not supported...!");
        return;
      }

      initusb();
      usbConnectedListener.current = BiominiSlim2.usbConnectedListener(async () => {
        await initusb();
      });

      usbDisconnectedListener.current = BiominiSlim2.usbDisconnectedListener(async () => {
        await BiominiSlim2.removeDevice();
      });
    } catch (er: any) {
      showAndroidToast(er?.message);
    }
    return () => {
      usbConnectedListener.current?.remove();
      usbDisconnectedListener.current?.remove();
    };
  };

  return (
    <Stack.Navigator initialRouteName={'login'}>
      <Stack.Screen
        name="login"
        component={Login}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="verification"
        component={DrawerNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="responseform"
        component={ResponseForm}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="webview"
        component={WebViewScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};

export default ScreenStacks;