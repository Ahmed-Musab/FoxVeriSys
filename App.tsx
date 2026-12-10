import { useEffect, useLayoutEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import BootSplash from 'react-native-bootsplash';
import MainStack from './src/navigations/MainStack';
import { getTokenSecure, TOKEN_KEY } from './src/utils/Constants';
import Config from 'react-native-config';
import { navigate, resetAndNavigate } from './src/navigations/NavigationService';
import { changeBaseUrl, setAxiosToken } from './src/services/Axios';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { RootSiblingParent } from 'react-native-root-siblings';
import { checkDeviceSecurity } from './src/utils/RootDetection';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import useApi from './src/hooks/useApi';
import { getTransactionId } from './src/services/Actions';

const queryClient = new QueryClient();

const App = () => {
  const { request: getTransacId, loading: loadingTransac } = useApi(getTransactionId);

  useLayoutEffect(() => {
    (async () => {
      let token = await getTokenSecure(TOKEN_KEY as string);
      setAxiosToken(token as string)
      setTimeout(async () => {
        await BootSplash.hide({ fade: true });
      }, 2000)
      checkDeviceSecurity()
      await changeBaseUrl();
      token && await getTransacId({
        lastVerifyCheck: false,
        citizenNumber: '',
      });
      !token ? navigate("login") : resetAndNavigate("verification")
    })();
  }, [])

  useLayoutEffect(() => {
    setTimeout(async () => {
         await BootSplash.hide({ fade: true });
       }, 2000)
    navigate("verification")
  }, [])
  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView>
        <SafeAreaView style={{ flex: 1 }}>
          <MainStack />
        </SafeAreaView>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}

export default App;
