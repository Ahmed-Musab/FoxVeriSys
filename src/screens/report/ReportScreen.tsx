import React, { useRef, useState } from 'react';
import {
    View,
    ScrollView,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    Platform,
    StatusBar,
    Modal,
    Dimensions,
} from 'react-native';
import { Colors, showAndroidToast } from '../../utils/Constants';
import StyledText from '../../components/StyledText';
import Spacer from '../../components/Spacer';
import { Icon } from '@rneui/themed';
import { resetAndNavigate } from '../../navigations/NavigationService';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import DropDownPicker from 'react-native-dropdown-picker';
import { format } from 'date-fns';

const { width, height } = Dimensions.get('window');

const STATIC_ROWS = [
    {
        citizenNumber: '5430328255095',
        trackingId: '880008789816',
        contactNumber: '03000000000',
        areaName: 'SINDH',
        requestSendDate: '2026-01-14T14:02:53',
        requestTime: '2026-01-14T14:02:53',
        responseCode: 100,
        responseDescription: 'successful',
        responseDate: '2026-01-14T14:02:55',
        responseTime: '2026-01-14T14:02:55',
        verificationOfficer: 'msuhaq',
    },
    {
        citizenNumber: '4200092002001',
        trackingId: '333804655803',
        contactNumber: '03220244030',
        areaName: 'SINDH',
        requestSendDate: '2026-01-14T15:10:22',
        requestTime: '2026-01-14T15:10:22',
        responseCode: 116,
        responseDescription: 'citizen number does not exist in test data lookup',
        responseDate: '2026-01-14T15:10:24',
        responseTime: '2026-01-14T15:10:24',
        verificationOfficer: 'msuhaq',
    },
    {
        citizenNumber: '4210156789012',
        trackingId: '991785231081302311',
        contactNumber: '03331244033',
        areaName: 'PUNJAB',
        requestSendDate: '2026-01-15T09:45:10',
        requestTime: '2026-01-15T09:45:10',
        responseCode: 100,
        responseDescription: 'successful',
        responseDate: '2026-01-15T09:45:12',
        responseTime: '2026-01-15T09:45:12',
        verificationOfficer: 'ahussain',
    },
    {
        citizenNumber: '3520198765432',
        trackingId: '771002344901',
        contactNumber: '03451234567',
        areaName: 'KPK',
        requestSendDate: '2026-01-15T11:30:05',
        requestTime: '2026-01-15T11:30:05',
        responseCode: 122,
        responseDescription: 'fingerprint verification failed, please try again',
        responseDate: '2026-01-15T11:30:08',
        responseTime: '2026-01-15T11:30:08',
        verificationOfficer: 'rfarooq',
    },
];

const DEMO_SUCCESS = {
    transactionId: '6102958931500958931',
    branch: 'Head Office BR (0001)',
    citizenNumber: '5430328255095',
    biometricTrackingId: '880008789816',
    verificationPin: '538fbxj0',
    contactNumber: '03000000000',
    areaName: 'SINDH',
    responseCode: 100,
    responseMessage: 'successful',
};

const DEMO_FAIL = {
    transactionId: '5917102311081102311',
    branch: 'Head Office BR (0001)',
    citizenNumber: '4200092002001',
    biometricTrackingId: '333804655803',
    verificationPin: '4etmkkvw',
    contactNumber: '03220244030',
    areaName: 'SINDH',
    responseCode: 116,
    responseMessage: 'citizen number does not exist in test data lookup',
};

type ReportRow = typeof STATIC_ROWS[0];
type VerifyResponse = typeof DEMO_SUCCESS;

const safeFormat = (isoStr?: string, fmt = 'dd-MM-yyyy') => {
    if (!isoStr) return '—';
    try { return format(new Date(isoStr), fmt); } catch { return isoStr; }
};
const isOk = (code?: string | number) => String(code) === '100';

const FL = ({ text }: { text: string }) => (
    <StyledText style={st.fieldLabel}>{text}</StyledText>
);

const DateField = ({
    label, value, onPress, onClear,
}: { label: string; value: Date | null; onPress: () => void; onClear: () => void }) => (
    <View style={{ flex: 1 }}>
        <FL text={label} />
        <TouchableOpacity style={st.inputBox} onPress={onPress} activeOpacity={0.7}>
            <Icon name="event" color={Colors.blue} size={20} />
            <StyledText style={[st.inputTxt, !value && { color: Colors.gray2 }]}>
                {'  '}{value ? format(value, 'dd-MM-yyyy') : 'DD-MM-YYYY'}
            </StyledText>
            {value && (
                <TouchableOpacity onPress={onClear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Icon name="close" color={Colors.gray2} size={16} />
                </TouchableOpacity>
            )}
        </TouchableOpacity>
    </View>
);

const StatusBadge = ({ code }: { code?: string | number }) => {
    const ok = isOk(code);
    return (
        <View style={[st.badge, ok ? st.badgeGreen : st.badgeRed]}>
            <StyledText style={[st.badgeTxt, { color: ok ? '#1b5e20' : '#b71c1c' }]}>
                {ok ? '✓  Success' : '✗  Failed'}
            </StyledText>
        </View>
    );
};

// Detailed Report Modal Component for Successful Transactions
const DetailedReportModal = ({ visible, onClose, data }: { visible: boolean; onClose: () => void; data: ReportRow | null }) => {
    if (!data) return null;

    const printDate = format(new Date(), 'dd-MM-yyyy');

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={st.modalOverlay}>
                <View style={st.modalContent}>
                    <View style={st.modalHeader}>
                        <StyledText style={st.modalTitle}>NADRA Proof of Life Report</StyledText>
                        <TouchableOpacity onPress={onClose} style={st.modalCloseBtn}>
                            <Icon name="close" color={Colors.blue} size={24} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        <View style={st.reportHeader}>
                            <StyledText style={st.bankName}>AL BARAKA BANK (PAKISTAN) LIMITED</StyledText>
                            <StyledText style={st.reportSubtitle}>Verification Report</StyledText>
                        </View>

                        <View style={st.reportTable}>
                            <View style={st.reportRow}>
                                <View style={st.reportLabelCell}>
                                    <StyledText style={st.reportLabel}>Report Print Date</StyledText>
                                </View>
                                <View style={st.reportValueCell}>
                                    <StyledText style={st.reportValue}>{printDate}</StyledText>
                                </View>
                            </View>

                            <View style={st.reportRow}>
                                <View style={st.reportLabelCell}>
                                    <StyledText style={st.reportLabel}>Citizen Number</StyledText>
                                </View>
                                <View style={st.reportValueCell}>
                                    <StyledText style={st.reportValue}>{data.citizenNumber}</StyledText>
                                </View>
                            </View>

                            <View style={st.reportRow}>
                                <View style={st.reportLabelCell}>
                                    <StyledText style={st.reportLabel}>Tracking ID</StyledText>
                                </View>
                                <View style={st.reportValueCell}>
                                    <StyledText style={st.reportValue}>{data.trackingId}</StyledText>
                                </View>
                            </View>

                            <View style={st.reportRow}>
                                <View style={st.reportLabelCell}>
                                    <StyledText style={st.reportLabel}>Contact Number</StyledText>
                                </View>
                                <View style={st.reportValueCell}>
                                    <StyledText style={st.reportValue}>{data.contactNumber}</StyledText>
                                </View>
                            </View>

                            <View style={st.reportRow}>
                                <View style={st.reportLabelCell}>
                                    <StyledText style={st.reportLabel}>Area Name</StyledText>
                                </View>
                                <View style={st.reportValueCell}>
                                    <StyledText style={st.reportValue}>{data.areaName}</StyledText>
                                </View>
                            </View>

                            <View style={st.reportRow}>
                                <View style={st.reportLabelCell}>
                                    <StyledText style={st.reportLabel}>Request Send Date</StyledText>
                                </View>
                                <View style={st.reportValueCell}>
                                    <StyledText style={st.reportValue}>{safeFormat(data.requestSendDate)}</StyledText>
                                </View>
                            </View>

                            <View style={st.reportRow}>
                                <View style={st.reportLabelCell}>
                                    <StyledText style={st.reportLabel}>Request Time</StyledText>
                                </View>
                                <View style={st.reportValueCell}>
                                    <StyledText style={st.reportValue}>{safeFormat(data.requestTime, 'HH:mm:ss')}</StyledText>
                                </View>
                            </View>

                            <View style={st.reportRow}>
                                <View style={st.reportLabelCell}>
                                    <StyledText style={st.reportLabel}>Response Code</StyledText>
                                </View>
                                <View style={st.reportValueCell}>
                                    <StyledText style={[st.reportValue, { color: '#1b5e20', fontWeight: '700' }]}>
                                        {data.responseCode}
                                    </StyledText>
                                </View>
                            </View>

                            <View style={st.reportRow}>
                                <View style={st.reportLabelCell}>
                                    <StyledText style={st.reportLabel}>Response Description</StyledText>
                                </View>
                                <View style={st.reportValueCell}>
                                    <StyledText style={st.reportValue}>{data.responseDescription}</StyledText>
                                </View>
                            </View>

                            <View style={st.reportRow}>
                                <View style={st.reportLabelCell}>
                                    <StyledText style={st.reportLabel}>Response Date</StyledText>
                                </View>
                                <View style={st.reportValueCell}>
                                    <StyledText style={st.reportValue}>{safeFormat(data.responseDate)}</StyledText>
                                </View>
                            </View>

                            <View style={st.reportRow}>
                                <View style={st.reportLabelCell}>
                                    <StyledText style={st.reportLabel}>Response Time</StyledText>
                                </View>
                                <View style={st.reportValueCell}>
                                    <StyledText style={st.reportValue}>{safeFormat(data.responseTime, 'HH:mm:ss')}</StyledText>
                                </View>
                            </View>

                            <View style={st.reportRow}>
                                <View style={st.reportLabelCell}>
                                    <StyledText style={st.reportLabel}>Verification Officer</StyledText>
                                </View>
                                <View style={st.reportValueCell}>
                                    <StyledText style={st.reportValue}>{data.verificationOfficer}</StyledText>
                                </View>
                            </View>
                        </View>

                        <View style={st.reportFooter}>
                            <StyledText style={st.footerText}>Nadra Proof of Life</StyledText>
                            <StyledText style={st.footerSubText}>Verified by NADRA Biometric System</StyledText>
                        </View>
                    </ScrollView>

                    <TouchableOpacity style={st.closeReportBtn} onPress={onClose}>
                        <StyledText style={st.closeReportBtnText}>Close</StyledText>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

// Enhanced Record Card with Report Button for Successful Transactions
const RecordCard = ({ row, onViewReport }: { row: ReportRow; onViewReport: (row: ReportRow) => void }) => {
    const [expanded, setExpanded] = useState(false);
    const ok = isOk(row.responseCode);
    
    return (
        <View style={st.recordCard}>
            <View style={[st.recordStrip, { backgroundColor: ok ? Colors.blue : '#c62828' }]} />
            <View style={st.recordBody}>
                <TouchableOpacity activeOpacity={0.85} onPress={() => setExpanded(v => !v)}>
                    <View style={st.recordTopRow}>
                        <View style={{ flex: 1 }}>
                            <StyledText style={st.recordCnic} numberOfLines={1}>{row.citizenNumber}</StyledText>
                            <StyledText style={st.recordMeta}>{safeFormat(row.requestSendDate)}{'  ·  '}{row.verificationOfficer}</StyledText>
                        </View>
                        <StatusBadge code={row.responseCode} />
                    </View>
                    {expanded && (
                        <View style={st.expandWrap}>
                            <View style={st.expandDivider} />
                            <DetailRow label="Tracking ID" value={row.trackingId} />
                            <DetailRow label="Contact No." value={row.contactNumber} />
                            <DetailRow label="Area" value={row.areaName} />
                            <DetailRow label="Request Date" value={safeFormat(row.requestSendDate)} />
                            <DetailRow label="Request Time" value={safeFormat(row.requestTime, 'HH:mm:ss')} />
                            <DetailRow label="Response Code" value={String(row.responseCode)} codeAccent />
                            <DetailRow label="Description" value={row.responseDescription} />
                            <DetailRow label="Response Date" value={safeFormat(row.responseDate)} />
                            <DetailRow label="Response Time" value={safeFormat(row.responseTime, 'HH:mm:ss')} />
                            <DetailRow label="Officer" value={row.verificationOfficer} />
                        </View>
                    )}
                    <View style={st.chevronWrap}>
                        <Icon name={expanded ? 'keyboard-arrow-up' : 'keyboard-arrow-down'} color={Colors.gray2} size={20} />
                    </View>
                </TouchableOpacity>
                
                {/* Report Button - Only for successful transactions */}
                {ok && (
                    <TouchableOpacity 
                        style={st.reportBtn}
                        onPress={() => onViewReport(row)}
                    >
                        <Icon name="receipt" color={Colors.blue} size={16} />
                        <StyledText style={st.reportBtnText}>  View Detailed Report</StyledText>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
};

const DetailRow = ({ label, value, codeAccent }: {
    label: string; value?: string; codeAccent?: boolean;
}) => (
    <View style={st.detailRow}>
        <StyledText style={st.detailLabel}>{label}</StyledText>
        <StyledText style={[st.detailValue, codeAccent && {
            color: isOk(value) ? '#1b5e20' : '#b71c1c', fontWeight: '700',
        }]}>
            {value || '—'}
        </StyledText>
    </View>
);

const VerificationResponseCard = ({
    response, onDismiss,
}: { response: VerifyResponse; onDismiss: () => void }) => {
    const ok = isOk(response.responseCode);

    const RF = ({ label, value, accent }: { label: string; value: string; accent?: boolean }) => (
        <View style={{ flex: 1 }}>
            <StyledText style={rc.rLabel}>{label}</StyledText>
            <View style={rc.rBox}>
                <StyledText
                    numberOfLines={1}
                    style={[rc.rValue, accent && { color: ok ? '#1b5e20' : '#b71c1c', fontWeight: '700' }]}
                >
                    {value}
                </StyledText>
            </View>
        </View>
    );

    return (
        <View style={[rc.card, { borderTopColor: ok ? '#27ae60' : '#c0392b' }]}>
            <View style={[rc.banner, { backgroundColor: ok ? '#27ae60' : '#c0392b' }]}>
                <View style={rc.bannerLeft}>
                    <Icon name={ok ? 'check-circle' : 'warning'} color="#fff" size={16} />
                    <StyledText style={rc.bannerTxt} numberOfLines={2}>
                        {'  '}{ok
                            ? 'successful'
                            : `NADRA responded with ${response.responseCode} ${response.responseMessage}`}
                    </StyledText>
                </View>
                <TouchableOpacity onPress={onDismiss} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Icon name="close" color="#fff" size={18} />
                </TouchableOpacity>
            </View>

            <View style={[rc.resultSection, { borderTopColor: ok ? '#27ae60' : '#c0392b' }]}>
                <StyledText style={rc.resultTitle}>Result</StyledText>

                <View style={rc.resultField}>
                    <StyledText style={rc.rLabel}>Citizen Number</StyledText>
                    <View style={rc.rBox}>
                        <StyledText style={rc.rValue}>{response.citizenNumber}</StyledText>
                    </View>
                </View>

                <View style={rc.resultField}>
                    <StyledText style={rc.rLabel}>Response Status Code</StyledText>
                    <View style={rc.rBox}>
                        <StyledText style={[rc.rValue, { color: ok ? '#1b5e20' : '#b71c1c', fontWeight: '700' }]}>
                            {String(response.responseCode)}
                        </StyledText>
                    </View>
                </View>

                <View style={rc.resultField}>
                    <StyledText style={rc.rLabel}>Response Message</StyledText>
                    <View style={rc.rBox}>
                        <StyledText style={rc.rValue}>{response.responseMessage}</StyledText>
                    </View>
                </View>
            </View>
        </View>
    );
};

const PolReport = ({ navigation }) => {
    const [txnId, setTxnId] = useState('');
    const [vCnic, setVCnic] = useState('');
    const [vContact, setVContact] = useState('');
    const [vPin, setVPin] = useState('');
    const [verifyLoading, setVerifyLoading] = useState(false);
    const [verifyResponse, setVerifyResponse] = useState<VerifyResponse | null>(null);
    const [reportModalVisible, setReportModalVisible] = useState(false);
    const [selectedReport, setSelectedReport] = useState<ReportRow | null>(null);

    const [openBranch, setOpenBranch] = useState(false);
    const [valueBranch, setValueBranch] = useState<string | null>(null);
    const [itemsBranch] = useState([
        { label: 'Head Office BR (0001)', value: 'HO_0001' },
        { label: 'Karachi Main (0002)', value: 'KHI_0002' },
        { label: 'Lahore Central (0003)', value: 'LHR_0003' },
    ]);

    const [openArea, setOpenArea] = useState(false);
    const [valueArea, setValueArea] = useState<string | null>(null);
    const [itemsArea] = useState([
        { label: 'SINDH', value: 'SINDH' },
        { label: 'PUNJAB', value: 'PUNJAB' },
        { label: 'KPK', value: 'KPK' },
        { label: 'BALOCHISTAN', value: 'BALOCHISTAN' },
        { label: 'ISLAMABAD', value: 'ISLAMABAD' },
        { label: 'GILGIT BALTISTAN', value: 'GB' },
        { label: 'AZAD KASHMIR', value: 'AJK' },
    ]);

    const handleVerify = () => {
        setVerifyLoading(true);
        setTimeout(() => {
            setVerifyResponse(vCnic.trim().startsWith('5') ? DEMO_FAIL : DEMO_SUCCESS);
            ref.current?.scrollTo({
                y: 0,
                animated: true,
            });
            setVerifyLoading(false);
        }, 900);
    };

    const handleVerifyReset = () => {
        setTxnId(''); setVCnic(''); setVContact(''); setVPin('');
        setValueBranch(null); setValueArea(null);
        setVerifyResponse(null);
    };

    const [cnic, setCnic] = useState('');
    const [fromDate, setFromDate] = useState<Date | null>(null);
    const [toDate, setToDate] = useState<Date | null>(null);
    const [pickerTarget, setPickerTarget] = useState<'from' | 'to' | null>(null);
    const [rows, setRows] = useState<ReportRow[]>([]);
    const [searched, setSearched] = useState(false);
    const [loading, setLoading] = useState(false);

    const validate = () => {
        const hasCnic = cnic.trim().length > 0;
        const hasFrom = fromDate !== null;
        const hasTo = toDate !== null;
        if (!hasCnic && !(hasFrom && hasTo)) {
            showAndroidToast('Please enter CNIC or Date Range to generate the report.');
            return false;
        }
        if ((hasFrom && !hasTo) || (!hasFrom && hasTo)) {
            showAndroidToast('Please select both From Date and To Date.');
            return false;
        }
        if (hasFrom && hasTo && fromDate! > toDate!) {
            showAndroidToast('From Date cannot be after To Date.');
            return false;
        }
        return true;
    };

    const handleGenerate = () => {
        if (!validate()) return;
        setLoading(true);
        setTimeout(() => {
            let filtered = [...STATIC_ROWS];
            if (cnic.trim()) filtered = filtered.filter(r => r.citizenNumber.includes(cnic.trim()));
            if (fromDate && toDate) {
                filtered = filtered.filter(r => {
                    const d = new Date(r.requestSendDate);
                    return d >= fromDate! && d <= toDate!;
                });
            }
            setRows(filtered);
            setSearched(true);
            setLoading(false);
            if (filtered.length === 0) showAndroidToast('No records found for the given criteria.');
        }, 800);
    };

    const handleReset = () => {
        setCnic(''); setFromDate(null); setToDate(null);
        setRows([]); setSearched(false);
    };

    const onDateConfirm = (date: Date) => {
        if (pickerTarget === 'from') setFromDate(date);
        else setToDate(date);
        setPickerTarget(null);
    };

    const handleViewReport = (row: ReportRow) => {
        setSelectedReport(row);
        setReportModalVisible(true);
    };

    const ref = useRef(null);
    
    return (
        <View style={st.root}>
            <StatusBar backgroundColor={Colors.blue} />

            <View style={st.header}>
                <View style={st.headerTop}>
                    <TouchableOpacity onPress={() => navigation?.openDrawer()} style={{ padding: 5 }}>
                        <Icon name='menu-fold' type='ant-design' color={Colors.white} size={24} />
                    </TouchableOpacity>
                    <StyledText style={st.headerTitle}>POL Report</StyledText>
                    <View style={st.placeholder} />
                </View>
            </View>

            <ScrollView
                ref={ref}
                contentContainerStyle={st.scroll}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View style={st.mainContainer}>
                    {verifyResponse && (
                        <VerificationResponseCard
                            response={verifyResponse}
                            onDismiss={() => setVerifyResponse(null)}
                        />
                    )}

                    <View style={[st.card, { zIndex: 100 }]}>
                        <View style={st.cardTitleRow}>
                            <Icon name="verified-user" color={Colors.blue} size={20} />
                            <StyledText style={st.cardTitle}>  Proof of Life Verification</StyledText>
                        </View>

                        <View style={st.formPad}>
                            <View style={st.fieldContainer}>
                                <FL text="Transaction ID" />
                                <View style={st.inputBox}>
                                    <TextInput
                                        style={st.inputTxt}
                                        value={txnId}
                                        onChangeText={setTxnId}
                                        placeholder="e.g. 6102958931500958931"
                                        placeholderTextColor={Colors.gray2}
                                        keyboardType="number-pad"
                                        cursorColor={Colors.blue}
                                    />
                                </View>
                            </View>

                            <View style={[st.fieldContainer, { zIndex: openBranch ? 300 : 10 }]}>
                                <FL text="Branch" />
                                <DropDownPicker
                                    open={openBranch}
                                    value={valueBranch}
                                    items={itemsBranch}
                                    setOpen={setOpenBranch}
                                    setValue={setValueBranch}
                                    setItems={() => { }}
                                    placeholder="Select branch"
                                    placeholderStyle={st.ddPlaceholder}
                                    style={st.ddStyle}
                                    dropDownContainerStyle={st.ddContainer}
                                    textStyle={st.ddText}
                                    ArrowDownIconComponent={() => <Icon name="chevron-down" type="font-awesome" color={Colors.blue} size={18} />}
                                    ArrowUpIconComponent={() => <Icon name="chevron-up" type="font-awesome" color={Colors.blue} size={18} />}
                                    listMode="SCROLLVIEW"
                                    zIndex={300}
                                    zIndexInverse={1000}
                                />
                            </View>

                            <View style={st.fieldContainer}>
                                <FL text="Citizen Number (CNIC)" />
                                <View style={st.inputBox}>
                                    <TextInput
                                        style={st.inputTxt}
                                        value={vCnic}
                                        onChangeText={setVCnic}
                                        placeholder="5430328255095"
                                        placeholderTextColor={Colors.gray2}
                                        keyboardType="number-pad"
                                        maxLength={13}
                                        cursorColor={Colors.blue}
                                    />
                                </View>
                            </View>

                            <View style={st.fieldContainer}>
                                <FL text="Biometric Tracking ID" />
                                <View style={st.inputBox}>
                                    <TextInput
                                        style={st.inputTxt}
                                        placeholder="e.g. 880008789816"
                                        placeholderTextColor={Colors.gray2}
                                        keyboardType="number-pad"
                                        cursorColor={Colors.blue}
                                    />
                                </View>
                            </View>

                            <View style={st.fieldContainer}>
                                <FL text="Verification Pin" />
                                <View style={st.inputBox}>
                                    <TextInput
                                        style={st.inputTxt}
                                        value={vPin}
                                        onChangeText={setVPin}
                                        placeholder="e.g. 538fbxj0"
                                        placeholderTextColor={Colors.gray2}
                                        cursorColor={Colors.blue}
                                    />
                                </View>
                            </View>

                            <View style={st.fieldContainer}>
                                <FL text="Contact Number" />
                                <View style={st.inputBox}>
                                    <TextInput
                                        style={st.inputTxt}
                                        value={vContact}
                                        onChangeText={setVContact}
                                        placeholder="03XXXXXXXXX"
                                        placeholderTextColor={Colors.gray2}
                                        keyboardType="number-pad"
                                        maxLength={11}
                                        cursorColor={Colors.blue}
                                    />
                                </View>
                            </View>

                            <View style={[st.fieldContainer, { zIndex: openArea ? 200 : 5 }]}>
                                <FL text="Area Name" />
                                <DropDownPicker
                                    open={openArea}
                                    value={valueArea}
                                    items={itemsArea}
                                    setOpen={setOpenArea}
                                    setValue={setValueArea}
                                    setItems={() => { }}
                                    placeholder="Select area"
                                    placeholderStyle={st.ddPlaceholder}
                                    style={st.ddStyle}
                                    dropDownContainerStyle={st.ddContainer}
                                    textStyle={st.ddText}
                                    ArrowDownIconComponent={() => <Icon name="chevron-down" type="font-awesome" color={Colors.blue} size={18} />}
                                    ArrowUpIconComponent={() => <Icon name="chevron-up" type="font-awesome" color={Colors.blue} size={18} />}
                                    listMode="SCROLLVIEW"
                                    zIndex={200}
                                    zIndexInverse={1000}
                                />
                            </View>

                            <View style={st.verifyBtnRow}>
                                <TouchableOpacity
                                    style={[st.verifyBtn, verifyLoading && { opacity: 0.75 }]}
                                    onPress={handleVerify}
                                    disabled={verifyLoading}
                                >
                                    {verifyLoading
                                        ? <ActivityIndicator color={Colors.white} size="small" />
                                        : (
                                            <>
                                                <Icon name="verified-user" color={Colors.white} size={17} />
                                                <StyledText style={st.verifyBtnTxt}>  Verify</StyledText>
                                            </>
                                        )}
                                </TouchableOpacity>

                                <TouchableOpacity style={st.verifyResetBtn} onPress={handleVerifyReset}>
                                    <Icon name="refresh" color={Colors.blue} size={17} />
                                    <StyledText style={st.verifyResetTxt}>  Reset</StyledText>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>

                    <View style={st.card}>
                        <View style={st.cardTitleRow}>
                            <Icon name="filter-list" color={Colors.blue} size={20} />
                            <StyledText style={st.cardTitle}>  Search Filters</StyledText>
                        </View>

                        <View style={st.formPad}>
                            <View style={st.fieldContainer}>
                                <FL text="CNIC Number" />
                                <View style={st.inputBox}>
                                    <Icon name="badge" color={Colors.blue} size={18} style={{ marginRight: 6 }} />
                                    <TextInput
                                        style={st.inputTxt}
                                        value={cnic}
                                        onChangeText={setCnic}
                                        placeholder="e.g. 5430328255095"
                                        placeholderTextColor={Colors.gray2}
                                        keyboardType="number-pad"
                                        maxLength={13}
                                        cursorColor={Colors.blue}
                                    />
                                    {cnic.length > 0 && (
                                        <TouchableOpacity onPress={() => setCnic('')} style={{ padding: 4 }}>
                                            <Icon name="close" color={Colors.gray2} size={16} />
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </View>

                            <View style={st.fieldContainer}>
                                <DateField
                                    label="From Date"
                                    value={fromDate}
                                    onPress={() => setPickerTarget('from')}
                                    onClear={() => setFromDate(null)}
                                />
                            </View>

                            <View style={st.fieldContainer}>
                                <DateField
                                    label="To Date"
                                    value={toDate}
                                    onPress={() => setPickerTarget('to')}
                                    onClear={() => setToDate(null)}
                                />
                            </View>

                            <View style={st.hintRow}>
                                <Icon name="info-outline" color={Colors.gray2} size={13} />
                                <StyledText style={st.hintTxt}>{'  '}Enter CNIC, a date range, or both to search.</StyledText>
                            </View>

                            <View style={st.actionRow}>
                                <TouchableOpacity style={st.btnReset} onPress={handleReset}>
                                    <Icon name="refresh" color={Colors.blue} size={18} />
                                    <StyledText style={st.btnResetTxt}>  Reset</StyledText>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[st.btnGenerate, loading && { opacity: 0.75 }]}
                                    onPress={handleGenerate}
                                    disabled={loading}
                                >
                                    {loading
                                        ? <ActivityIndicator color={Colors.white} size="small" />
                                        : (
                                            <>
                                                <Icon name="search" color={Colors.white} size={18} />
                                                <StyledText style={st.btnGenerateTxt}>  Generate Report</StyledText>
                                            </>
                                        )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>

                    {searched && (
                        <View style={st.card}>
                            <View style={st.resultsHeader}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Icon name="format-list-bulleted" color={Colors.blue} size={19} />
                                    <StyledText style={st.cardTitle}>  Results</StyledText>
                                    <View style={st.countPill}>
                                        <StyledText style={st.countTxt}>{rows.length}</StyledText>
                                    </View>
                                </View>
                            </View>

                            {rows.length === 0
                                ? (
                                    <View style={st.emptyBox}>
                                        <Icon name="search-off" color={Colors.gray2} size={44} />
                                        <StyledText style={st.emptyTxt}>No records found.</StyledText>
                                        <StyledText style={st.emptySubTxt}>Try adjusting your CNIC or date range.</StyledText>
                                    </View>
                                )
                                : (
                                    <View style={st.recordList}>
                                        {rows.map((row, idx) => (
                                            <RecordCard key={idx} row={row} onViewReport={handleViewReport} />
                                        ))}
                                    </View>
                                )}
                        </View>
                    )}

                    <Spacer size={40} />
                </View>
            </ScrollView>

            <DetailedReportModal
                visible={reportModalVisible}
                onClose={() => setReportModalVisible(false)}
                data={selectedReport}
            />

            <DateTimePickerModal
                isVisible={pickerTarget !== null}
                mode="date"
                date={pickerTarget === 'from' ? (fromDate ?? new Date()) : (toDate ?? new Date())}
                maximumDate={new Date()}
                onConfirm={onDateConfirm}
                onCancel={() => setPickerTarget(null)}
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                accentColor={Colors.blue}
                buttonTextColorIOS={Colors.blue}
            />
        </View>
    );
};

export default PolReport;

const st = StyleSheet.create({
    root: { flex: 1, backgroundColor: Colors.white },

    header: {
        backgroundColor: Colors.blue,
        borderBottomRightRadius: 90,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 20,
    },
    headerTitle: {
        color: Colors.white,
        fontWeight: '500',
        fontSize: 28,
    },
    placeholder: {
        width: 40,
    },

    scroll: {
        flexGrow: 1,
        padding: 20,
    },

    mainContainer: {
        flex: 1,
        borderColor: 'black',
        borderWidth: 0.5,
        borderRadius: 10,
        overflow: 'hidden',
        backgroundColor: Colors.white,
    },

    card: {
        backgroundColor: Colors.white,
        marginBottom: 14,
        overflow: 'hidden',
    },
    cardTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.blue },
    formPad: { padding: 16 },

    fieldContainer: {
        marginBottom: 16,
    },

    fieldLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.black,
        marginBottom: 8,
        marginLeft: 5,
    },
    inputBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.gray,
        borderRadius: 10,
        paddingHorizontal: 12,
        height: 55,
    },
    inputTxt: {
        flex: 1,
        fontSize: 14,
        color: Colors.black,
        paddingVertical: 0,
    },

    ddStyle: {
        backgroundColor: Colors.gray,
        borderColor: '#e0e4ea',
        borderRadius: 10,
        minHeight: 55,
        paddingHorizontal: 12,
    },
    ddContainer: {
        backgroundColor: Colors.white,
        borderColor: '#e0e4ea',
        borderRadius: 10,
        elevation: 8,
    },
    ddText: { fontSize: 14, color: Colors.black },
    ddPlaceholder: { color: Colors.gray2, fontSize: 14 },

    verifyBtnRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 12,
        paddingTop: 8,
        paddingBottom: 4,
    },
    verifyBtn: {
        backgroundColor: '#27ae60',
        borderRadius: 10,
        paddingHorizontal: 28,
        height: 50,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 2,
    },
    verifyBtnTxt: { color: Colors.white, fontWeight: '700', fontSize: 14 },
    verifyResetBtn: {
        borderWidth: 1.5,
        borderColor: Colors.blue,
        borderRadius: 10,
        paddingHorizontal: 20,
        height: 50,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.white,
    },
    verifyResetTxt: { color: Colors.blue, fontWeight: '700', fontSize: 14 },

    hintRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingBottom: 4 },
    hintTxt: { fontSize: 11, color: Colors.gray2 },
    actionRow: { flexDirection: 'row', paddingTop: 10, gap: 10 },
    btnReset: {
        flex: 1, height: 48, borderRadius: 10,
        borderWidth: 1.5, borderColor: Colors.blue,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        backgroundColor: Colors.white,
    },
    btnResetTxt: { color: Colors.blue, fontWeight: '700', fontSize: 14 },
    btnGenerate: {
        flex: 2.2, height: 48, borderRadius: 10,
        backgroundColor: Colors.blue,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    },
    btnGenerateTxt: { color: Colors.white, fontWeight: '700', fontSize: 14 },

    resultsHeader: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14,
        borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
    },
    countPill: {
        backgroundColor: Colors.blue, borderRadius: 12,
        paddingHorizontal: 8, paddingVertical: 2, marginLeft: 8,
    },
    countTxt: { color: Colors.white, fontSize: 11, fontWeight: '700' },
    emptyBox: { alignItems: 'center', paddingVertical: 40 },
    emptyTxt: { color: '#555', fontSize: 15, fontWeight: '600', marginTop: 12 },
    emptySubTxt: { color: Colors.gray2, fontSize: 12, marginTop: 4 },
    recordList: { padding: 12, gap: 10 },
    recordCard: {
        borderRadius: 12,
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: '#e8ecf0',
        overflow: 'hidden',
        elevation: 1,
        marginBottom: 2,
    },
    recordStrip: { height: 4 },
    recordBody: { padding: 12 },
    recordTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    recordCnic: { fontSize: 14, fontWeight: '700', color: '#1a1a1a' },
    recordMeta: { fontSize: 12, color: '#888', marginTop: 3 },
    badge: { borderRadius: 12, paddingHorizontal: 9, paddingVertical: 3, alignSelf: 'flex-start' },
    badgeGreen: { backgroundColor: '#e8f5e9' },
    badgeRed: { backgroundColor: '#ffebee' },
    badgeTxt: { fontSize: 11, fontWeight: '700' },
    expandWrap: { marginTop: 10 },
    expandDivider: { height: 1, backgroundColor: '#f0f0f0', marginBottom: 10 },
    detailRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 5 },
    detailLabel: { width: 112, fontSize: 12, color: '#888', fontWeight: '600', flexShrink: 0 },
    detailValue: { flex: 1, fontSize: 12, color: '#222' },
    chevronWrap: { alignItems: 'center', marginTop: 6 },
    reportBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#e8f5e9',
        paddingVertical: 8,
        marginTop: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#c8e6c9',
    },
    reportBtnText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.blue,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        width: width * 0.9,
        maxHeight: height * 0.85,
        padding: 20,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        paddingBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.blue,
    },
    modalCloseBtn: {
        padding: 5,
    },
    reportHeader: {
        alignItems: 'center',
        marginBottom: 20,
    },
    bankName: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.blue,
        textAlign: 'center',
    },
    reportSubtitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#555',
        marginTop: 5,
    },
    reportTable: {
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 8,
        overflow: 'hidden',
    },
    reportRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    reportLabelCell: {
        width: '40%',
        backgroundColor: '#f5f5f5',
        padding: 12,
        borderRightWidth: 1,
        borderRightColor: '#e0e0e0',
    },
    reportLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: '#555',
    },
    reportValueCell: {
        width: '60%',
        padding: 12,
        backgroundColor: Colors.white,
    },
    reportValue: {
        fontSize: 12,
        color: '#333',
    },
    reportFooter: {
        marginTop: 20,
        alignItems: 'center',
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: '#e0e0e0',
    },
    footerText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.blue,
    },
    footerSubText: {
        fontSize: 10,
        color: '#888',
        marginTop: 5,
    },
    closeReportBtn: {
        backgroundColor: Colors.blue,
        borderRadius: 8,
        paddingVertical: 12,
        alignItems: 'center',
        marginTop: 20,
    },
    closeReportBtnText: {
        color: Colors.white,
        fontSize: 14,
        fontWeight: '600',
    },
});

const rc = StyleSheet.create({
    card: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        marginBottom: 14,
        elevation: 4,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 3 },
    },
    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 14,
        paddingVertical: 11,
    },
    bannerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
    bannerTxt: { color: '#fff', fontWeight: '700', fontSize: 13, flexShrink: 1 },
    grid: { paddingHorizontal: 14, paddingTop: 14 },
    row: { flexDirection: 'row', marginBottom: 10 },
    gap: { width: 10 },
    rLabel: { fontSize: 11, fontWeight: '700', color: '#333', marginBottom: 4 },
    rBox: {
        backgroundColor: '#f5f6f8',
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#e2e5ea',
        paddingHorizontal: 10,
        paddingVertical: 9,
        minHeight: 36,
        justifyContent: 'center',
    },
    rValue: { fontSize: 12, color: '#222' },
    verifyRow: { alignItems: 'center', paddingVertical: 12 },
    verifyBtn: {
        backgroundColor: '#27ae60',
        borderRadius: 8,
        paddingHorizontal: 28,
        paddingVertical: 11,
        flexDirection: 'row',
        alignItems: 'center',
    },
    verifyBtnTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },
    resultSection: {
        borderTopWidth: 2,
        paddingHorizontal: 14,
        paddingTop: 14,
        paddingBottom: 16,
    },
    resultTitle: { fontSize: 14, fontWeight: '700', color: '#333', marginBottom: 12 },
    resultField: { marginBottom: 10 },
});