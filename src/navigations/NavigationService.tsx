import { createNavigationContainerRef, StackActions } from '@react-navigation/native';
import { setAxiosToken } from '../services/Axios';
import { deleteTokenSecure, LoginData, storeData, TOKEN_KEY } from '../utils/Constants';
import Config from 'react-native-config';
import { ToastAndroid } from 'react-native';

export const navigationRef = createNavigationContainerRef();

// Standard navigation
export const navigate = (name: any, params?: any) => {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name, params);
  }
};

// Go back to the previous screen
export const goBack = () => {
  if (navigationRef.isReady()) {
    navigationRef.goBack();
  }
};

// Reset the stack and navigate to a specific screen
export const resetAndNavigate = (name: string, params?: any) => {
  if (navigationRef.isReady()) {
    navigationRef.reset({
      index: 0,
      routes: [{ name, params }],
    });
  }
};

export const checkSerialExists = (response, serialNumber) => {
  if (!response || !Array.isArray(response.allocatedScanners)) {
    ToastAndroid.show('Invalid response from server.', ToastAndroid.LONG);
    return false;
  }

  const found = response.allocatedScanners.some(scanner =>
    scanner.includes(serialNumber)
  );

  if (!found) {
    ToastAndroid.show(
      `This device is not authorized for your account. Serial No: ${serialNumber}`,
      ToastAndroid.LONG
    );
  }

  return found;
};


export const onLogout = async () => {
  setAxiosToken("");
  await deleteTokenSecure(TOKEN_KEY as any)
  // await deleteTokenSecure(Config?.RESPONSESTORE as any)
  await storeData(LoginData as any, {})
  resetAndNavigate("login")
}