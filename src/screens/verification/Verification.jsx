import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Modal,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Switch,
    TextInput,
    TouchableOpacity,
    View,
    Alert
} from 'react-native';
import { Icon } from '@rneui/themed';
import BiominiSlim2 from 'react-native-biomini-slim-2';
import DropDownPicker from 'react-native-dropdown-picker';
import Clipboard from '@react-native-clipboard/clipboard';
import { launchCamera } from 'react-native-image-picker';
import { PERMISSIONS } from 'react-native-permissions';
import { Camera, getCameraDevice, useCodeScanner } from 'react-native-vision-camera';
import StyledText from '../../components/StyledText';
import useApi from '../../hooks/useApi';
import { checkSerialExists, navigate, onLogout } from '../../navigations/NavigationService';
import {
    getAreas,
    getTransactionId,
    LastVerification,
    lastVerificationByUser,
    VerifyFingerPrint,
} from '../../services/Actions';
import { getActiveIdentityTypes, getActivePurposes } from '../../services/Actions';
import { Colors, getData, LoginData, showAndroidToast } from '../../utils/Constants';
import { checkAndRequestPermission } from '../login/Login';
import { useQuery } from '@tanstack/react-query';
import { Picker } from '@react-native-picker/picker';

const FINGER_INDEX_OPTIONS = [
    { label: 'Right Thumb', value: 1 },
    { label: 'Right Index Finger', value: 2 },
    { label: 'Right Middle Finger', value: 3 },
    { label: 'Right Ring Finger', value: 4 },
    { label: 'Right Little Finger', value: 5 },
    { label: 'Left Thumb', value: 6 },
    { label: 'Left Index Finger', value: 7 },
    { label: 'Left Middle Finger', value: 8 },
    { label: 'Left Ring Finger', value: 9 },
    { label: 'Left Little Finger', value: 10 },
];

const ACCOUNT_TYPE_OPTIONS = [
    { label: 'Current', value: 'Current' },
    { label: 'Saving', value: 'Saving' },
];

const EMPTY_ITEMS = [];

const INITIAL_FORM_DATA = {
    identityType: null,
    purpose: null,
    remarks: '',
    accountNumber: '',
    accountTitle: '',
    citizenNumber: '',
    contactNumber: '03',
    transanctionId: '',
    fingerIndex: null,
    accountType: null,
    area: null,
    DeviceType: 'BIOMINI',
    fingerTemplate: '',
};

const Verification = ({ navigation }) => {
    const [formData, setFormData] = useState(INITIAL_FORM_DATA);
    const [lastVerifyCheck, setLastVerifyCheck] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [areaOptions, setAreaOptions] = useState([]);

    const [userData, setUserData] = useState({});
    const [lastCnic, setLastCnic] = useState('');
    const [errorPrint, setErrorPrint] = useState('');
    const [modalVisible, setModalVisible] = useState(false);

    const cnicRef = useRef(null);
    const phoneRef = useRef(null);

    const { request: getTransacId, loading: loadingTransac } = useApi(getTransactionId);
    const { request: verifyFingerPrint, loading: loadingFingerPrint } = useApi(VerifyFingerPrint);
    const { request: getLastVerification, loading: loadingLastVerification } = useApi(LastVerification);
    const { request: getLastVerificationByUser, loading: loadingLastByUser } = useApi(lastVerificationByUser);

    const devices = Camera.getAvailableCameraDevices();
    const device = getCameraDevice(devices, 'back');

    const isOtherPurpose = formData.purpose === 'Other';
    const isAccountOpening = formData.purpose === 'Account Opening';

    const { data: identityTypes, isLoading: identityTypesLoading, isError: identityTypesIsError, error: identityTypesError } = useQuery({
        queryKey: ['identity-types'],
        queryFn: getActiveIdentityTypes,
    });

    const { data: purposes, isLoading: purposesLoading, isError: purposesIsError, error: purposesError } = useQuery({
        queryKey: ['purposes'],
        queryFn: getActivePurposes,
    });

useEffect(() => {
        Alert.alert(identityTypes)
    }, []);

    const extractList = (raw) => {
        if (Array.isArray(raw)) return raw;
        if (Array.isArray(raw?.result)) return raw.result;
        if (Array.isArray(raw?.result?.items)) return raw.result.items;
        if (Array.isArray(raw?.items)) return raw.items;
        return EMPTY_ITEMS;
    };

    const identityTypeItems = useMemo(() => extractList(identityTypes), [identityTypes]);
    const purposeItems = useMemo(() => extractList(purposes), [purposes]);

    useEffect(() => {
        if (identityTypesIsError) {
            showAndroidToast(`Identity Types error: ${identityTypesError?.message || 'Unauthorized / Network error'}`);
        }
    }, [identityTypesIsError, identityTypesError]);

    useEffect(() => {
        if (purposesIsError) {
            showAndroidToast(`Purposes error: ${purposesError?.message || 'Unauthorized / Network error'}`);
        }
    }, [purposesIsError, purposesError]);

    const updateField = (key, value) => {
        if (key === 'contactNumber') {
            if (typeof value === 'string' && value.length > 1 && value.startsWith('03')) {
                setFormData(prev => ({ ...prev, contactNumber: value }));
            }
            return;
        }
        setFormData(prev => ({ ...prev, [key]: value }));
    };

    const loadAreas = async () => {
        try {
            const areas = await getAreas();
            const mapped = areas?.items?.map((area) => ({
                label: area?.name,
                value: area?.id,
            })) || [];
            setAreaOptions(mapped);
        } catch (err) {
            showAndroidToast(err || 'Get Areas Failed!');
        }
    };

    useEffect(() => {
        (async () => {
            const data = await getData(LoginData);
            setUserData(data);
            loadAreas();
        })();
    }, []);

    const resetForm = (keepCitizenNumber = false) => {
        setFormData(prev => ({
            ...INITIAL_FORM_DATA,
            citizenNumber: keepCitizenNumber ? prev.citizenNumber : '',
        }));
        setErrorPrint('');
    };

    const codeScanner = useCodeScanner({
        codeTypes: ['qr', 'codabar', 'ean-13'],
        onCodeScanned: (codes) => {
            const raw = codes[0]?.value?.slice(12, 25);
            if (raw) {
                updateField('citizenNumber', raw);
                showAndroidToast('Successfully fetched ID Number!');
            } else {
                showAndroidToast('ID Number not found, please try again.');
            }
            setModalVisible(false);
        },
    });

    const scanIdFromCamera = async () => {
        try {
            updateField('citizenNumber', '');
            await checkAndRequestPermission(PERMISSIONS.ANDROID.CAMERA);
            const result = await launchCamera({ mediaType: 'photo', cameraType: 'back' });
            const uri = result?.assets?.[0]?.uri;
            if (!uri) return;

            const recogText = await BiominiSlim2.getImageText(String(uri));
            const cnicPattern = /\b\d{5}-\d{7}-\d{1}\b/;

            const matched = Array.isArray(recogText)
                ? recogText
                    .map((el) => el.text?.trim().match(cnicPattern)?.[0])
                    .find(Boolean)
                : null;

            if (matched) {
                const cleanId = matched.replace(/-/g, '');
                updateField('citizenNumber', cleanId);
                showAndroidToast('Successfully fetched ID Number!');
            } else {
                showAndroidToast('ID Number not found, please try again.');
            }
        } catch (err) {
            if (
                err?.code !== 'ImageLoadError' &&
                err?.message !== 'Exception in HostFunction: uriString'
            ) {
                showAndroidToast(err?.message || 'Camera scan failed.');
            }
        }
    };

    const captureFinger = async () => {
        try {
            updateField('fingerTemplate', '');
            setErrorPrint('');
            const deviceName = await BiominiSlim2.getCurrentDeviceName();
            if (deviceName === 'null') {
                await BiominiSlim2.createBioMiniDevice();
            }
            const serialNo = await BiominiSlim2.getDeviceSerialNumber();
            const found = await checkSerialExists(userData, serialNo);
            if (!found) return;

            const fingerPrintInfo = await BiominiSlim2.doSingleCapture();
            if (!fingerPrintInfo?.image) {
                showAndroidToast('Please try again.');
            }
            const template = fingerPrintInfo?.template || '';
            updateField('fingerTemplate', template);
            if (template) {
                Clipboard.setString(template);
            }
        } catch (error) {
            showAndroidToast(error?.message);
            setErrorPrint(error?.message);
        }
    };

    const handleGetTransactionId = async () => {
        try {
            if (lastVerifyCheck && formData.citizenNumber.length < 13) {
                cnicRef.current?.focus();
                showAndroidToast('ID Number must be 13 digits.');
                return;
            }
            const result = await getTransacId({
                lastVerifyCheck,
                citizenNumber: formData.citizenNumber,
            });
            if (result) {
                if (lastCnic && lastCnic !== formData.citizenNumber) {
                    resetForm(true);
                }
                setLastCnic(formData.citizenNumber);
                updateField('transanctionId', String(result));
            }
        } catch (err) {
            showAndroidToast(err || 'Get Transaction ID Failed!');
        }
    };

    const handleVerifyAccount = () => {
        if (isAccountOpening) {
            showAndroidToast('Verification is not applicable for new Account Opening.');
            return;
        }
        if (!formData.accountNumber.trim()) {
            showAndroidToast('Please enter Account Number.');
            return;
        }
        // TODO: Wire up account verification API when endpoint is available
        showAndroidToast('Account verification service is not configured yet.');
    };

const dummyResponse = [{
  "transactionId": "TXN-20261210-001",
  "sessionId": "SESSION-987654",
  "cardType": "CNIC",
  "citizenNumber": "4210112345671",
  "responseStatus": {
    "message": "Biometric verification successful",
    "status": "SUCCESS",
    "code": "00"
  },
  "personalData": {
    "name": "Muhammad Ahmed",
    "fatherHusbandName": "Muhammad Musab",
    "presentAddress": "House 123, Gulshan-e-Iqbal, Karachi",
    "permanentAddress": "House 456, Karachi, Pakistan",
    "expiryDate": "2030-05-15T00:00:00",
    "dateOfBirth": "2002-08-20T00:00:00",
    "birthPlace": "Karachi"
  },
  "fingerIndex": [1, 2, 3]
}]

    const handleSubmit = async () => {
        try {
            if (lastVerifyCheck) {
                // if (!formData.citizenNumber || !formData.transanctionId) {
                //     showAndroidToast('ID Number & Transaction ID are required!');
                //     return;
                // }
                if (!formData.citizenNumber) {
                    showAndroidToast('ID Number required!');
                    return;
                }
                if (isNaN(Number(formData.transanctionId))) {
                    showAndroidToast('Transaction ID must be a number.');
                    return;
                }
                // const verify = await getLastVerification({
                //     citizenNumber: formData.citizenNumber,
                //     transanctionId: formData.transanctionId,
                // });
                // if (verify) {
                //     navigate('responseform', { verify: verify?.responseData });
                //     resetForm();
                // }
                 navigate('responseform', {verify: dummyResponse[0]});
                return;
            }

            const requiredFields = [
                'identityType',
                'purpose',
                'transanctionId',
                'contactNumber',
                'fingerIndex',
                'accountType',
                'area',
                'fingerTemplate',
            ];

            const missingRequired = requiredFields.some(
                key => formData[key] === null || formData[key] === '' || formData[key] === undefined
            );

            if (missingRequired || (isOtherPurpose && !formData.remarks.trim())) {
                showAndroidToast(
                    isOtherPurpose && !formData.remarks.trim()
                        ? 'Remarks is mandatory when Purpose is "Other".'
                        : 'All required fields must be filled!'
                );
                return;
            }

            // const verify = await verifyFingerPrint(formData);
            // if (verify) {
            //     navigate('responseform', { verify: verify?.responseData });
            //     resetForm();
            // }
            navigate('responseform', { verify: dummyResponse[0] });
        } catch (err) {
            showAndroidToast(err || 'Verification request failed!');
        }
    };

    const handleShowLastVerification = async () => {
        const lastResponse = await getLastVerificationByUser(formData.citizenNumber);
        if (lastResponse) {
            navigate('responseform', { viewLastRes: true, verify: lastResponse?.responseData });
            resetForm();
        }
    };

    const toggleDropdown = (key) => (val) => {
        const isOpen = typeof val === 'function' ? val(openDropdown === key) : val;
        setOpenDropdown(isOpen ? key : null);
    };

    return (
        <View style={styles.container}>
            <StatusBar backgroundColor={Colors.blue} />

            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerActions}>
                    <TouchableOpacity onPress={() => navigation?.openDrawer()} style={{ padding: 5 }}>
                        <Icon name="menu-fold" type="ant-design" color={Colors.white} size={24} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={onLogout}>
                        <Icon name="logout" type="ant-design" color={Colors.white} size={26} />
                    </TouchableOpacity>
                </View>
                <Pressable>
                    <StyledText style={styles.headerTitle}>Verification</StyledText>
                </Pressable>
            </View>

            {/* Form Card */}
            <View style={styles.card}>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    {/* Identity Type */}
                    <View style={styles.fieldGroup}>
                        <StyledText style={styles.label}>Identity Type</StyledText>
                        <View style={styles.pickerWrapper}>
                            <Picker
                                mode="dropdown"
                                selectedValue={formData.identityType ?? ''}
                                dropdownIconColor={Colors.blue}
                                dropdownIconRippleColor="#e2e8f0"
                                style={styles.picker}
                                onValueChange={(val) => updateField('identityType', val || null)}
                            >
                                <Picker.Item enabled={false} label="Select Identity Type" value="" color={Colors.gray3} />
                                {identityTypesLoading ? (
                                    <Picker.Item label="Loading..." value="" color={Colors.gray3} />
                                ) : identityTypesIsError ? (
                                    <Picker.Item label="Failed to load (login/network)" value="" color="#b03a2e" />
                                ) : (
                                    identityTypeItems?.map((identity, idx) => {
                                        const label = identity?.name ?? identity?.label ?? String(identity);
                                        const val = identity?.name ?? identity?.value ?? identity?.id ?? label;
                                        return (
                                            <Picker.Item key={identity?.id ?? idx} label={label} value={val} color={Colors.black} />
                                        );
                                    })
                                )}
                            </Picker>
                        </View>
                    </View>

                    {/* Purpose */}
                    <View style={styles.fieldGroup}>
                        <StyledText style={styles.label}>Purpose</StyledText>
                        <View style={styles.pickerWrapper}>
                            <Picker
                                mode="dropdown"
                                selectedValue={formData.purpose ?? ''}
                                dropdownIconColor={Colors.blue}
                                dropdownIconRippleColor="#e2e8f0"
                                style={styles.picker}
                                onValueChange={(val) => {
                                    const next = val || null;
                                    setFormData(prev => ({
                                        ...prev,
                                        purpose: next,
                                        remarks: next === 'Other' ? prev.remarks : '',
                                    }));
                                }}
                            >
                                <Picker.Item enabled={false} label="Select Purpose" value="" color={Colors.gray3} />
                                {purposesLoading ? (
                                    <Picker.Item label="Loading..." value="" color={Colors.gray3} />
                                ) : purposesIsError ? (
                                    <Picker.Item label="Failed to load (login/network)" value="" color="#b03a2e" />
                                ) : (
                                    purposeItems?.map((purpose, idx) => {
                                        const label = purpose?.name ?? purpose?.label ?? String(purpose);
                                        const val = purpose?.name ?? purpose?.value ?? purpose?.id ?? label;
                                        return (
                                            <Picker.Item key={purpose?.id ?? idx} label={label} value={val} color={Colors.black} />
                                        );
                                    })
                                )}
                            </Picker>
                        </View>
                    </View>

                    {/* Remarks */}
                    <View style={styles.fieldGroup}>
                        <StyledText style={styles.label}>Remarks</StyledText>
                        <View style={[styles.inputBox, !isOtherPurpose && styles.disabledBox]}>
                            <TextInput
                                editable={isOtherPurpose}
                                maxLength={500}
                                value={formData.remarks}
                                onChangeText={(txt) => updateField('remarks', txt)}
                                placeholder={isOtherPurpose ? 'Enter remarks' : ''}
                                placeholderTextColor={Colors.gray2}
                                cursorColor={Colors.blue}
                                style={[styles.input, { flex: 1 }]}
                            />
                            <StyledText style={styles.counterText}>
                                {formData.remarks.length} / 500
                            </StyledText>
                        </View>
                        <StyledText style={styles.remarksHint}>
                            Mandatory when Purpose is "Other"; otherwise disabled.
                        </StyledText>
                    </View>

                    {/* Account Number + Verify */}
                    <View style={styles.fieldGroup}>
                        <StyledText style={styles.label}>Account Number</StyledText>
                        <View style={styles.rowInput}>
                            <View style={[styles.inputBox, { flex: 1 }, isAccountOpening && styles.disabledBox]}>
                                <TextInput
                                    editable={!isAccountOpening}
                                    value={formData.accountNumber}
                                    onChangeText={(txt) => updateField('accountNumber', txt)}
                                    placeholder="Account Number"
                                    placeholderTextColor={Colors.gray2}
                                    keyboardType="number-pad"
                                    cursorColor={Colors.blue}
                                    style={styles.input}
                                />
                            </View>
                            <TouchableOpacity
                                disabled={isAccountOpening}
                                onPress={handleVerifyAccount}
                                style={[styles.inlineBtn, isAccountOpening && styles.disabledBtn]}
                            >
                                <StyledText style={styles.inlineBtnText}>Verify</StyledText>
                            </TouchableOpacity>
                        </View>
                        <StyledText style={styles.helperHint}>
                            Verification is not applicable for new Account Opening.
                        </StyledText>
                    </View>

                    {/* Account Title */}
                    <View style={styles.fieldGroup}>
                        <StyledText style={styles.label}>Account Title</StyledText>
                        <View style={[styles.inputBox, styles.disabledBox]}>
                            <TextInput
                                editable={false}
                                value={formData.accountTitle}
                                placeholder="Filled after Verify"
                                placeholderTextColor={Colors.gray3}
                                style={styles.input}
                            />
                        </View>
                    </View>

                    {/* ID Number */}
                    <View style={styles.fieldGroup}>
                        <StyledText style={styles.label}>ID Number</StyledText>
                        <View style={styles.inputBox}>
                            <TextInput
                                ref={cnicRef}
                                maxLength={13}
                                keyboardType="number-pad"
                                value={formData.citizenNumber}
                                onChangeText={(txt) => updateField('citizenNumber', txt)}
                                onBlur={() => {
                                    if (formData.citizenNumber.length > 0 && formData.citizenNumber.length < 13) {
                                        cnicRef.current?.focus();
                                        showAndroidToast('ID Number must be 13 digits.');
                                    }
                                }}
                                placeholder="Enter or Scan ID Number"
                                placeholderTextColor={Colors.gray2}
                                cursorColor={Colors.blue}
                                style={[styles.input, { flex: 1 }]}
                            />
                            <TouchableOpacity onPress={scanIdFromCamera} style={styles.iconBtn}>
                                <Icon name="camera" type="ionicon" color={Colors.blue} size={26} />
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={async () => {
                                    await checkAndRequestPermission(PERMISSIONS.ANDROID.CAMERA);
                                    setModalVisible(true);
                                }}
                                style={styles.iconBtn}
                            >
                                <Icon name="qrcode" type="font-awesome" color={Colors.blue} size={26} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Contact Number */}
                    <View style={styles.fieldGroup}>
                        <StyledText style={styles.label}>Contact Number</StyledText>
                        <View style={styles.inputBox}>
                            <TextInput
                                ref={phoneRef}
                                maxLength={11}
                                keyboardType="number-pad"
                                value={formData.contactNumber}
                                onChangeText={(txt) => updateField('contactNumber', txt)}
                                onBlur={() => {
                                    if (formData.contactNumber.length > 0 && formData.contactNumber.length < 11) {
                                        phoneRef.current?.focus();
                                        showAndroidToast('Phone number must be 11 digits.');
                                    }
                                }}
                                placeholder="Contact Number"
                                placeholderTextColor={Colors.gray2}
                                cursorColor={Colors.blue}
                                style={styles.input}
                            />
                        </View>
                    </View>

                    {/* Transaction ID + Get */}
                    <View style={styles.fieldGroup}>
                        <StyledText style={styles.label}>Transaction ID</StyledText>
                        <View style={styles.rowInput}>
                            <View style={[styles.inputBox, styles.disabledBox, { flex: 1 }]}>
                                <TextInput
                                    editable={false}
                                    value={formData.transanctionId}
                                    placeholder="Transaction ID"
                                    placeholderTextColor={Colors.gray2}
                                    style={styles.input}
                                />
                            </View>
                            <TouchableOpacity
                                disabled={loadingTransac}
                                onPress={handleGetTransactionId}
                                style={styles.inlineBtn}
                            >
                                {loadingTransac ? (
                                    <ActivityIndicator color={Colors.white} size="small" />
                                ) : (
                                    <StyledText style={styles.inlineBtnText}>Get</StyledText>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Finger Index */}
                    <View style={styles.fieldGroup}>
                        <StyledText style={styles.label}>Finger Index</StyledText>
                        <DropDownPicker
                            listMode="MODAL"
                            open={openDropdown === 'fingerIndex'}
                            setOpen={toggleDropdown('fingerIndex')}
                            value={formData.fingerIndex}
                            setValue={(cb) => {
                                const next = typeof cb === 'function' ? cb(formData.fingerIndex) : cb;
                                updateField('fingerIndex', next);
                            }}
                            items={FINGER_INDEX_OPTIONS}
                            placeholder="Select Finger Index"
                            placeholderStyle={styles.placeholder}
                            style={styles.dropdown}
                            ArrowDownIconComponent={() => <Icon name="chevron-down" type="font-awesome" color={Colors.blue} size={20} />}
                            ArrowUpIconComponent={() => <Icon name="chevron-up" type="font-awesome" color={Colors.blue} size={20} />}
                        />
                    </View>

                    {/* NADRA Last Verification Switch */}
                    <View style={styles.switchRow}>
                        <StyledText style={styles.label}>NADRA Last Verification</StyledText>
                        <Switch
                            value={lastVerifyCheck}
                            onValueChange={setLastVerifyCheck}
                            trackColor={{ false: Colors.gray2, true: Colors.blue }}
                            thumbColor={Colors.white}
                        />
                    </View>

                    {/* Account Type */}
                    <View style={styles.fieldGroup}>
                        <StyledText style={styles.label}>Account Type</StyledText>
                        <DropDownPicker
                            listMode="MODAL"
                            open={openDropdown === 'accountType'}
                            setOpen={toggleDropdown('accountType')}
                            value={formData.accountType}
                            setValue={(cb) => {
                                const next = typeof cb === 'function' ? cb(formData.accountType) : cb;
                                updateField('accountType', next);
                            }}
                            items={ACCOUNT_TYPE_OPTIONS}
                            placeholder="Select Account Type"
                            placeholderStyle={styles.placeholder}
                            style={styles.dropdown}
                            ArrowDownIconComponent={() => <Icon name="chevron-down" type="font-awesome" color={Colors.blue} size={20} />}
                            ArrowUpIconComponent={() => <Icon name="chevron-up" type="font-awesome" color={Colors.blue} size={20} />}
                        />
                    </View>

                    {/* Area Name */}
                    <View style={styles.fieldGroup}>
                        <StyledText style={styles.label}>Area Name</StyledText>
                        <DropDownPicker
                            listMode="MODAL"
                            open={openDropdown === 'area'}
                            setOpen={toggleDropdown('area')}
                            onOpen={loadAreas}
                            value={formData.area}
                            setValue={(cb) => {
                                const next = typeof cb === 'function' ? cb(formData.area) : cb;
                                updateField('area', next);
                            }}
                            items={areaOptions}
                            placeholder="Select Area Name"
                            placeholderStyle={styles.placeholder}
                            style={styles.dropdown}
                            ArrowDownIconComponent={() => <Icon name="chevron-down" type="font-awesome" color={Colors.blue} size={20} />}
                            ArrowUpIconComponent={() => <Icon name="chevron-up" type="font-awesome" color={Colors.blue} size={20} />}
                        />
                    </View>

                    {/* Finger Template + Capture Finger */}
                    <View style={styles.fieldGroup}>
                        <StyledText style={styles.label}>Finger Template</StyledText>
                        <View style={styles.rowInput}>
                            <View style={[styles.inputBox, { flex: 1 }]}>
                                <StyledText
                                    numberOfLines={1}
                                    style={{
                                        flex: 1,
                                        color: formData.fingerTemplate || errorPrint ? Colors.black : Colors.gray2,
                                    }}
                                >
                                    {errorPrint
                                        ? errorPrint
                                        : formData.fingerTemplate
                                            ? 'Fingerprint retrieved successfully.'
                                            : 'Finger Scan Status'}
                                </StyledText>
                                <TouchableOpacity onPress={captureFinger}>
                                    <Image
                                        source={require('../../../assets/file12.png')}
                                        style={styles.fingerIcon}
                                    />
                                </TouchableOpacity>
                            </View>
                            <TouchableOpacity onPress={captureFinger} style={styles.inlineBtn}>
                                <StyledText style={styles.inlineBtnText}>Capture Finger</StyledText>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Action Buttons */}
                    <TouchableOpacity
                        disabled={loadingFingerPrint || loadingLastVerification}
                        onPress={handleSubmit}
                        style={[styles.actionBtn, { marginTop: 28 }]}
                    >
                        {loadingFingerPrint || loadingLastVerification ? (
                            <ActivityIndicator color={Colors.white} size="small" />
                        ) : (
                            <StyledText style={styles.actionBtnText}>Send Request for Verification</StyledText>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        disabled={loadingLastByUser}
                        onPress={handleShowLastVerification}
                        style={[styles.actionBtn, { backgroundColor: Colors.orange }]}
                    >
                        {loadingLastByUser ? (
                            <ActivityIndicator color={Colors.white} size="small" />
                        ) : (
                            <StyledText style={styles.actionBtnText}>Show Last Verification from Database</StyledText>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => resetForm()} style={styles.actionBtn}>
                        <StyledText style={styles.actionBtnText}>Reset</StyledText>
                    </TouchableOpacity>
                </ScrollView>
            </View>

            {/* QR Scanner Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                {device == null ? (
                    <ActivityIndicator testID="Loading" />
                ) : (
                    <View style={{ flex: 1 }}>
                        <Camera
                            focusable
                            enableZoomGesture={true}
                            style={StyleSheet.absoluteFill}
                            device={device}
                            codeScanner={codeScanner}
                            isActive={true}
                        />
                    </View>
                )}
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    header: {
        backgroundColor: Colors.blue,
        justifyContent: 'center',
        alignItems: 'center',
        borderBottomRightRadius: 90,
    },
    headerActions: {
        width: '85%',
        top: 22,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    headerTitle: {
        color: Colors.white,
        fontWeight: '500',
        fontSize: 35,
        marginVertical: 30,
    },
    card: {
        flex: 1,
        borderColor: Colors.black,
        borderWidth: 0.5,
        marginHorizontal: 16,
        marginVertical: 16,
        borderRadius: 10,
        overflow: 'hidden',
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 32,
    },
    fieldGroup: {
        marginBottom: 14,
    },
    label: {
        color: Colors.black,
        fontWeight: '700',
        marginBottom: 6,
    },
    inputBox: {
        minHeight: 50,
        backgroundColor: Colors.gray,
        borderRadius: 10,
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
    disabledBox: {
        opacity: 0.7,
    },
    input: {
        flex: 1,
        color: Colors.black,
        paddingVertical: 10,
    },
    placeholder: {
        color: Colors.gray2,
    },
    dropdown: {
        minHeight: 50,
        backgroundColor: Colors.gray,
        borderRadius: 10,
        borderWidth: 0,
        paddingHorizontal: 12,
    },
    pickerWrapper: {
        minHeight: 50,
        backgroundColor: Colors.gray,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#d4d4d8',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    picker: {
        width: '100%',
        height: 50,
        color: Colors.black,
    },
    rowInput: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    inlineBtn: {
        backgroundColor: Colors.orange,
        paddingHorizontal: 16,
        height: 50,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    disabledBtn: {
        opacity: 0.5,
    },
    inlineBtnText: {
        color: Colors.white,
        fontWeight: '600',
    },
    iconBtn: {
        marginLeft: 10,
    },
    counterText: {
        color: Colors.gray3,
        fontSize: 12,
        marginLeft: 8,
    },
    remarksHint: {
        color: '#b03a2e',
        fontSize: 12,
        marginTop: 4,
    },
    helperHint: {
        color: Colors.gray3,
        fontSize: 12,
        marginTop: 4,
    },
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
    },
    fingerIcon: {
        height: 30,
        width: 30,
        resizeMode: 'contain',
        marginLeft: 8,
    },
    actionBtn: {
        width: '100%',
        borderRadius: 25,
        backgroundColor: Colors.blue,
        minHeight: 48,
        paddingHorizontal: 16,
        paddingVertical: 10,
        marginTop: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionBtnText: {
        textAlign: 'center',
        color: Colors.white,
        fontSize: 15,
        fontWeight: '600',
    },
});

export default Verification;
