import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { View, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Colors } from '../utils/Constants';
import { Icon } from '@rneui/themed';
import StyledText from '../components/StyledText';
import Verification from '../screens/verification/Verification';
import ReportScreen from '../screens/report/ReportScreen';
import { onLogout } from './NavigationService';

const Drawer = createDrawerNavigator();

const CustomDrawerContent = ({ navigation }: any) => {
  return (
    <View style={styles.drawerContainer}>
      <View style={styles.drawerHeader}>
        <Image
          source={require('./../../assets/main_logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        {/* <StyledText style={styles.appName}>alBaraka Bank</StyledText>
        <StyledText style={styles.appTagline}>Biometric Verification System</StyledText> */}
      </View>

      <View style={styles.drawerMenu}>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => {
            navigation.navigate('Verification');
          }}>
          <Icon name='fingerprint' type='material-design-icons' color={Colors.blue} size={28} />
          <StyledText style={styles.menuText}>Verification</StyledText>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => {
            navigation.navigate('Report');
          }}>
          <Icon name='file-text' type='font-awesome' color={Colors.blue} size={22} />
          <StyledText style={styles.menuText}>Proof of Life Report</StyledText>
        </TouchableOpacity>
      </View>

      <View style={styles.drawerFooter}>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={onLogout}>
          <Icon name='logout' type='material-community' color={Colors.blue} size={24} />
          <StyledText style={styles.menuText}>Logout</StyledText>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const DrawerNavigator = () => {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerStyle: {
          backgroundColor: Colors.blue,
        },
        headerTintColor: Colors.white,
        headerTitleStyle: {
          fontWeight: 'bold',
        },
        drawerStyle: {
          width: 280,
        },
        headerShown:false
      }}>
      <Drawer.Screen
        name="Verification"
        component={Verification}
        // options={{
        //   title: 'Verification',
        //   drawerIcon: ({ color }) => (
        //     <Icon name='fingerprint' type='material-community' color={color} size={24} />
        //   ),
        // }}
      />
      <Drawer.Screen
        name="Report"
        component={ReportScreen}
        options={{
          title: 'Proof of Life Report',
          drawerIcon: ({ color }) => (
            <Icon name='file-text' type='font-awesome' color={color} size={24} />
          ),
        }}
      />
    </Drawer.Navigator>
  );
};

const styles = StyleSheet.create({
  drawerContainer: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  drawerHeader: {
    borderColor: Colors.blue,
    borderWidth: 1,
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomRightRadius: 30,
  },
  logo: {
    width: 180,
    height: 80,
    marginBottom: 10,
  },
  appName: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  appTagline: {
    color: Colors.white,
    fontSize: 12,
    marginTop: 5,
    opacity: 0.9,
  },
  drawerMenu: {
    flex: 1,
    paddingTop: 20,
  },
  drawerFooter: {
    paddingBottom: 30,
    borderTopWidth: 1,
    borderTopColor: Colors.gray,
    paddingTop: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  menuText: {
    marginLeft: 15,
    fontSize: 16,
    color: Colors.black,
  },
});

export default DrawerNavigator;