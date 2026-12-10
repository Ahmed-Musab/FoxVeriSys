import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StatusBar, ScrollView, Image, StyleSheet, Alert, Platform, PermissionsAndroid, Keyboard, ActivityIndicator, Button, Modal } from 'react-native';
import { Colors, deleteTokenSecure, getData, getTokenSecure, LoginData, showAndroidToast, storeData, storeTokenSecure, TOKEN_KEY, WEBURL } from '../../utils/Constants';
import { Icon } from '@rneui/themed';
import BiominiSlim2 from 'react-native-biomini-slim-2';
import { navigate, resetAndNavigate } from '../../navigations/NavigationService';
import Svg, { Text as SvgText } from 'react-native-svg';
import { check, request, RESULTS } from 'react-native-permissions';
import StyledText from '../../components/StyledText';
import Config from "react-native-config";
import * as Keychain from 'react-native-keychain';
import useApi from '../../hooks/useApi';
import { login } from '../../services/Actions';
import { changeBaseUrl, setAxiosToken } from '../../services/Axios';
import Spacer from '../../components/Spacer';
import { ScreenHeight, ScreenWidth } from '@rneui/base';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import DeviceInfo from 'react-native-device-info';
import Clipboard from '@react-native-clipboard/clipboard';
import Icons from 'react-native-vector-icons/Ionicons';

export const checkAndRequestPermission = async (permission: any) => {

    try {
        const result = await check(permission);
        switch (result) {
            case RESULTS.GRANTED:
                // console.log(`${permission} permission granted`);
                return true;
            case RESULTS.DENIED:
                // console.log(`${permission} permission denied, requesting...`);
                const requestResult = await request(permission);
                if (requestResult === RESULTS.GRANTED) {
                    // console.log(`${permission} permission granted after request`);
                    return true;
                } else {
                    // console.log(`${permission} permission denied after request`);
                    // Alert.alert('Permission Denied', `You need to grant ${permission} permission to proceed.`);
                    return false;
                }
            case RESULTS.BLOCKED:
                // console.log(`${permission} permission blocked`);
                Alert.alert('Permission Blocked', `Please enable ${permission} permission from settings.`);
                return false;
            default:
                // console.log('Unknown permission status');
                return false;
        }
    } catch (error) {
        console.error(`Error checking ${permission}:`, error);
        Alert.alert('Error', `An error occurred while checking ${permission} permission.`);
        return false;
    }
};


const Login = () => {
    const [captcha, setCaptcha] = useState(generateCaptcha());
    const [input, setInput] = useState('');
    const [secure, setSecure] = useState(true);
    const [uniqueId, setUniqueId] = useState('');
    const [formData, setFormData] = useState({
        username: '',
        password: '',
    });

    const scrollViewRef = useRef<any>(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [webUrl, setWebUrl] = useState('');

    // useEffect(() => {
    //     // registerUSB();
    //     const response = Keyboard.addListener('keyboardDidHide', () => {
    //         scrollViewRef.current.scrollTo({ x: 0, y: 0, animated: true });
    //     })
    //     return () => {
    //         response.remove();
    //     };
    // }, []);

    const handleInputChange = (key: string, value: any) => {
    setFormData(prevState => ({
        ...prevState,
        [key]: value,
    }));
};

const { request: loginRequest, loading, error, data } = useApi(login);

    // const handleLogin = async () => {
    //     try {
    //         const response = await loginRequest({ userNameOrEmailAddress: formData?.username, password: formData.password });
    //         console.log('Login Success:', response);
    //     } catch (err: any) {
    //         console.log('Login Failed:', err.message);
    //     }
    // };
    useEffect(() => {
        (async () => {
            const uniqueId = await DeviceInfo.getAndroidId();
            setUniqueId(uniqueId);
        })();
    }, [])
    const LoginFunc = async () => {
        try {
            // const username = "admin";
            // const password = "123Qwe";
            // if (formData.username !== username || formData.password !== password) {
            //     showAndroidToast('Username or Password is Incorrect.!');
            //     setCaptcha(generateCaptcha());
            //     setInput('');
            //     return
            // }
            // =================================================================================
            if (!formData.username.trim() || !formData.password.trim() || !input.trim()) {
                showAndroidToast('Kindly fill in all fields and complete the captcha to proceed.');
                return
            }
            if (input !== captcha) {
                setCaptcha(generateCaptcha());
                setInput('');
                handleInputChange('password', "");
                showAndroidToast('Incorrect CAPTCHA');
                return
            }
            else {
                await changeBaseUrl();
                // const androidId = await DeviceInfo.getUniqueId();
                const androidVersion = DeviceInfo.getSystemVersion();
                const body = {
                    userNameOrEmailAddress: formData.username.trim(),
                    password: formData?.password,
                    authorizedIMEI: uniqueId,
                    androidVersion: androidVersion,
                    rememberClient: true,
                }
                // console.warn("Login Body", body);

                Alert.alert("Login Body", JSON.stringify(body));

                const result = await loginRequest(body);

                if (result) {
                    storeTokenSecure(TOKEN_KEY as any, result?.accessToken)
                    storeData(LoginData as any, result)
                    setAxiosToken(result?.accessToken);
                    resetAndNavigate('verification')
                }
            }
        } catch (err: any) {
            setCaptcha(generateCaptcha());
            setInput('');
            handleInputChange('password', "")
            // showAndroidToast(err || 'Login failed!');
        }
    }


    function generateCaptcha() {
        // Generate a random 5-character string for the CAPTCHA
        const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < 5; i++) {
            result += characters.charAt(Math.floor(Math.random() * characters.length));
        }
        return result;
    }

    const handleRefresh = () => {
        setCaptcha(generateCaptcha());
    };
    useEffect(() => {
        if (!modalVisible) {
            (async () => {
                const getWebUrl = await getData('weburl');
                try {
                    if (getWebUrl === null) {
                        setWebUrl(WEBURL)
                        await storeData('weburl', WEBURL)
                        // setWebandPass("weburl", WEBURL)
                    }
                    else {
                        setWebUrl(getWebUrl)
                        // setWebandPass("weburl", getWebUrl ? getWebUrl : url)
                    }
                } catch (er: any) {
                    showAndroidToast(er?.message);
                }
            })();
        }
    }, [modalVisible]);
    const CustomCaptcha = () => (
        <View style={styles.container}>
            <TextInput
                style={styles.input}
                placeholder="Enter Here.."
                placeholderTextColor={Colors.gray2}
                value={input}
                onChangeText={(text) => setInput(text)}
            />
            <TouchableOpacity onPress={handleRefresh} style={styles.refreshButton}>
                <StyledText style={styles.refreshText}>⟲</StyledText>
            </TouchableOpacity>
            <View style={{ borderWidth: 1, borderColor: Colors.blue, borderRadius: 5 }}>
                <Svg height="50" width="123" style={styles.captchaBox}>
                    <SvgText
                        fill="black"
                        fontSize="30"
                        fontWeight="bold"
                        color={'black'}
                        fontStyle="italic"
                        x="10"
                        y="35"
                    >
                        {captcha}
                    </SvgText>
                </Svg>
            </View>
        </View>
    )

    return (
        <View style={{ flex: 1, backgroundColor: Colors.white }}>
            <StatusBar backgroundColor={Colors.white} barStyle="dark-content" />
            <View style={{ backgroundColor: Colors.white, justifyContent: 'center', alignItems: 'center', borderBottomRightRadius: 90, borderWidth: 1, borderTopWidth: 0, borderColor: Colors.black }}>
                {/* <View style={{ width: '85%' }}>
                    <TouchableOpacity>
                        <Icon name='align-right' type='feather' color={Colors.white} style={{ alignSelf: 'flex-end' }} size={30} />
                    </TouchableOpacity>
                </View> */}
                <Image source={require("./../../../assets/main_logo.png")} style={{ resizeMode: 'contain', width: 215, height: 150, marginBottom: 15 }} />
            </View>

            <View style={{ flex: 1, borderColor: 'black', borderWidth: 0.5, marginHorizontal: 20, marginVertical: 20, borderRadius: 10, overflow: 'hidden' }}>
                <View style={{ marginHorizontal: 20, marginTop: 20 }}>
                    <StyledText style={{ color: Colors.blue, fontSize: 22, fontWeight: '700' }}>Login</StyledText>
                    <StyledText style={{ color: Colors.gray3, fontSize: 12, marginTop: 5 }}>Please Login With Your Username and Password</StyledText>
                </View>
                <KeyboardAwareScrollView showsVerticalScrollIndicator={false} ref={scrollViewRef}>
                    <View style={{ marginTop: 25, }}>
                        <View style={{ width: '90%', height: 60, backgroundColor: Colors.gray, alignSelf: 'center', borderRadius: 10, flexDirection: 'row', alignItems: 'center' }}>
                            <TouchableOpacity>
                                <Icon name='user-alt' type='font-awesome-5' color={Colors.blue} style={{ marginLeft: 8 }} size={23} />
                            </TouchableOpacity>
                            <TextInput cursorColor={Colors.blue} style={{ width: '83%', height: 50, borderRadius: 10, paddingLeft: 10, color: Colors.black }} placeholder='Username'
                                autoCapitalize="none"
                                autoCorrect={false}
                                onChangeText={value => handleInputChange('username', value)}
                                placeholderTextColor={Colors.gray2} />
                        </View>
                    </View>
                    <View style={{ marginTop: 15 }}>
                        <View style={{ width: '90%', height: 60, backgroundColor: Colors.gray, alignSelf: 'center', borderRadius: 10, flexDirection: 'row', alignItems: 'center' }}>
                            <TouchableOpacity>
                                <Icon name='lock' type='material-community' color={Colors.blue} style={{ marginLeft: 8 }} size={25} />
                            </TouchableOpacity>
                            <TextInput value={formData?.password} secureTextEntry={secure} autoCapitalize="none" autoCorrect={false} cursorColor={Colors.blue} style={{ width: '74%', height: 50, borderRadius: 10, paddingLeft: 10, color: Colors.black }} placeholder='Password' onChangeText={value => handleInputChange('password', value)} placeholderTextColor={Colors.gray2} />
                            <TouchableOpacity onPress={() => setSecure(!secure)}>
                                <Icon name={secure ? 'eye-off-outline' : 'eye-outline'} type='material-community' color={Colors.blue} style={{ marginLeft: 8 }} size={25} />
                            </TouchableOpacity>
                        </View>
                    </View>
                    {CustomCaptcha()}
                    {/* <StyledText style={{color:Colors.blue,fontSize:12, fontWeight:'700',textAlign:'center', marginTop:10}}>FORGOT YOUR PASSWORD</StyledText> */}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center', marginTop: 35, }}>
                        <TouchableOpacity disabled={loading} onPress={LoginFunc} style={{ width: '70%', borderRadius: 30, backgroundColor: Colors.blue, height: 50, alignSelf: 'center', justifyContent: 'center' }}>
                            {!loading ? <StyledText style={{ textAlign: 'center', color: Colors.white, fontSize: 17, fontWeight: '500' }}>LOGIN</StyledText> :
                                <ActivityIndicator size={'small'} color={"white"} />}
                        </TouchableOpacity>
                        {/* <TouchableOpacity style={{}} onPress={() => setModalVisible(!modalVisible)}>
                            <Image source={require("../../../assets/settings.png")} style={{ width: 45, height: 45, resizeMode: 'contain', alignSelf: 'center' }} />
                        </TouchableOpacity> */}
                    </View>
                    {/* <StyledText style={{color:Colors.blue,fontSize:13, fontWeight:'400',textAlign:'center', marginTop:5}}>Don't have an account?<StyledText style={{color:Colors.blue}}> Sign up</StyledText></StyledText> */}
                    <View style={{ marginVertical: 30 }} />
                </KeyboardAwareScrollView>
                <View style={styles.footerContainer}>
                    <View style={styles.footerContent}>
                        <Text style={styles.versionText}>v{DeviceInfo.getVersion()}</Text>
                        <View style={styles.idWrapper}>
                            <Text style={styles.idText} numberOfLines={1} ellipsizeMode="middle">
                                {uniqueId}
                            </Text>
                            <TouchableOpacity
                                hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                                onPress={() => {
                                    Clipboard.setString(uniqueId);
                                    showAndroidToast('ID copied to clipboard');
                                }}
                                activeOpacity={0.7}
                                style={styles.copyButton}
                            >
                                <Icons name="copy-outline" size={11} color="#8E8E93" />
                            </TouchableOpacity>
                        </View>
                        {/* <View style={styles.idWrapper2}>
                            <Text style={styles.idText} numberOfLines={1} ellipsizeMode="middle">
                                {DeviceInfo.getSystemVersion()}
                            </Text>
                            <TouchableOpacity
                                hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                                onPress={() => {
                                    Clipboard.setString(DeviceInfo.getSystemVersion());
                                    showAndroidToast('Android Version copied to clipboard');
                                }}
                                activeOpacity={0.7}
                                style={styles.copyButton}
                            >
                                <Icons name="copy-outline" size={11} color="#8E8E93" />
                            </TouchableOpacity>
                        </View> */}
                    </View>
                </View>
                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={modalVisible}
                    onRequestClose={() => {
                        setModalVisible(!modalVisible);
                    }}>
                    <View style={{

                        flex: 1,
                        alignItems: 'center',
                        marginVertical: 10,
                        marginHorizontal: 10,
                        paddingHorizontal: 20,
                        backgroundColor: 'white',
                        borderRadius: 20,
                        height: '90%',
                        shadowColor: "#000",
                        shadowOffset: {
                            width: 0,
                            height: 3,
                        },
                        shadowOpacity: 0.29,
                        shadowRadius: 4.65,
                        elevation: 7,
                        borderColor: 'black',
                    }}>
                        <Text
                            onPress={() => {
                                setModalVisible(!modalVisible)
                            }}
                            style={{ color: 'black', marginTop: 10, fontSize: 15, alignSelf: 'flex-end', marginRight: 20 }}>
                            Close
                        </Text>

                        <View style={{ width: '100%', borderRadius: 10, padding: 15, marginTop: 20 }}>
                            <Image source={require("../../../assets/main_logo.png")} style={{ width: 230, height: 120, resizeMode: 'contain', alignSelf: 'center' }} />
                        </View>

                        <View style={{ marginVertical: 20, height: 100, width: '100%', alignSelf: 'center' }}>
                            <TextInput
                                style={{ width: '100%', height: 40, borderWidth: 1, borderColor: 'black', borderRadius: 15, paddingHorizontal: 15, alignSelf: 'center' }}
                                onChangeText={setWebUrl}
                                value={webUrl}
                                // value={String(webUrl?.weburl)}
                                placeholder="Enter Web URL to Change"
                            />
                            <Spacer size={15} />
                            <Spacer size={10} />
                            <View style={{ width: '80%', alignSelf: 'center' }}>
                                <Button
                                    color={'#192f4b'}
                                    onPress={async () => {
                                        try {
                                            if (webUrl?.trim() != "") {
                                                await storeData('weburl', webUrl);
                                                await changeBaseUrl();
                                                showAndroidToast('Web URL successfully updated!');
                                            } else {
                                                showAndroidToast('Insert Baseurl and try again');
                                            }
                                        } catch (er: any) {
                                            showAndroidToast(er.message);
                                        }
                                    }}
                                    title="Change Web URL"
                                />
                            </View>
                        </View>
                        <Spacer size={20} />
                    </View>
                </Modal>
            </View>
        </View>
    );
};

export default Login;

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingTop: 15,
        // backgroundColor: '#f5f5f5',
        borderRadius: 8,
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
    },
    input: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 5,
        paddingLeft: 6,
        height: 40,
        color: Colors.black,
        //   marginRight: 5,
    },
    refreshButton: {
        padding: 5,
        marginHorizontal: 5,
    },
    refreshText: {
        fontSize: 20,
        color: '#000',
    },
    captchaBox: {
        borderWidth: 10,
        borderColor: 'blue',
        padding: 5,
        borderRadius: 5,
        marginHorizontal: 5,
        backgroundColor: '#fff',
    },
    submitButton: {
        backgroundColor: '#b30000',
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 5,
        marginLeft: 5,
    },
    submitText: {
        color: 'white',
        fontWeight: 'bold',
    },
    footerContainer: {
        bottom: -3,
        left: 0,
        right: 0,
        alignItems: 'center',
        justifyContent: 'center',
    },
    footerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    versionText: {
        fontSize: 9,
        color: '#8E8E93',
        marginRight: 8,
        paddingRight: 8,
        borderRightWidth: 1,
        borderRightColor: 'rgba(142, 142, 147, 0.3)',
    },
    idWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginRight: 8,
        paddingRight: 8,
        // borderRightWidth: 1,
        borderRightColor: 'rgba(142, 142, 147, 0.3)',
    },
    idWrapper2: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    idText: {
        fontSize: 9,
        color: '#8E8E93',
        fontWeight: '400',
        maxWidth: 160,
    },
    copyButton: {
        padding: 2,
    },
});