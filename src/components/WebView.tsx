import React, { useRef, useState } from 'react';
import { View, StatusBar, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { WebView } from 'react-native-webview';
import StyledText from './StyledText'; // Update path if needed
import { Colors } from '../utils/Constants';
import { Icon } from '@rneui/themed';
import { resetAndNavigate } from '../navigations/NavigationService';

type Props = {
  route: any;
};

const WebViewScreen: React.FC<Props> = ({ route }) => {
  const url = route?.params?.url;
  const webViewRef = useRef(null);
  const [hasError, setHasError] = useState(false);

  const handleReload = () => {
    setHasError(false);
    webViewRef.current?.reload();
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.white }}>
      <StatusBar backgroundColor={Colors.blue} />

      <View style={styles.header}>
          <TouchableOpacity onPress={()=>resetAndNavigate('verification')}>
            <Icon name='arrow-back' color={Colors.white} style={{ alignSelf: 'flex-end' }} size={30} />
          </TouchableOpacity>
        <StyledText style={styles.headerText}>{'Verification'}</StyledText>
        <StyledText style={{opacity:0}}>{'.'}</StyledText>
      </View>

      {hasError ? (
        <View style={styles.errorContainer}>
          <StyledText style={styles.errorText}>Failed to load the page. Make sure you are connected to the internet.</StyledText>
          <TouchableOpacity style={styles.retryButton} onPress={handleReload}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <WebView
          ref={webViewRef}
          source={{ uri: url }}
          style={{ flex: 1 }}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          allowFileAccess={true}
          allowUniversalAccessFromFileURLs={true}
          originWhitelist={['*']}
          startInLoadingState={true}
          mixedContentMode="always"
          useWebKit={true}
          scalesPageToFit={true}
          allowsBackForwardNavigationGestures={true}
          cacheEnabled={true}
          androidHardwareAccelerationDisabled={false}
          setSupportMultipleWindows={false}
          onError={() => setHasError(true)}
          onHttpError={() => setHasError(true)}
        />
      )}
    </View>
  );
};

export default WebViewScreen;

const styles = StyleSheet.create({
  header: {
    backgroundColor: Colors.blue,
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomRightRadius: 90,
    flexDirection:'row',
    paddingLeft:15,
  },
  headerText: {
    color: Colors.white,
    fontWeight: '500',
    fontSize: 28,
    marginVertical: 30,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: Colors.black,
    marginBottom: 20,
    textAlign: 'center'
  },
  retryButton: {
    backgroundColor: Colors.blue,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
});
