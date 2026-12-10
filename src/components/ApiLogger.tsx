// import React, { useState, useEffect } from 'react';
// import {
//   View,
//   FlatList,
//   Button,
//   StyleSheet,
//   Pressable,
//   ToastAndroid,
//   Platform,
//   TouchableOpacity,
// } from 'react-native';
// import StyledText from '../components/StyledText';
// import { getApiLogs, clearApiLogs, ApiLogEntry } from '../utils/apiLogger';
// import { ms } from 'react-native-size-matters';
// import { Colors } from '../utils/Constants';
// import Clipboard from '@react-native-clipboard/clipboard';

// export default function ApiLogsScreen() {
//   const [logs, setLogs] = useState<ApiLogEntry[]>([]);
//   const [expandedSet, setExpandedSet] = useState<Set<number>>(new Set());

//   const loadLogs = async () => {
//     const all = await getApiLogs();
//     setLogs(all);
//     setExpandedSet(new Set()); 
//   };

//   const onClear = async () => {
//     await clearApiLogs();
//     setLogs([]);
//     setExpandedSet(new Set());
//   };

//   useEffect(() => {
//     loadLogs();
//     // const timer = setTimeout(loadLogs, 500);
//     // return () => clearTimeout(timer);
//   }, []);

//   const toggleExpand = (idx: number) => {
//     setExpandedSet(prev => {
//       const copy = new Set(prev);
//       if (copy.has(idx)) copy.delete(idx);
//       else copy.add(idx);
//       return copy;
//     });
//   };

//   const copyPayload = (payload: any) => {
//     const textToCopy = JSON.stringify(payload, null, 2);
//     Clipboard.setString(textToCopy);
//     if (Platform.OS === 'android') {
//       ToastAndroid.show('Copied to clipboard!', ToastAndroid.SHORT);
//     }
//   };

//   return (
//     <View style={styles.container}>
//       <View style={styles.buttons}>
//         <Button title="Refresh" onPress={loadLogs} />
//         <Button title="Clear Logs" onPress={onClear} color="red" />
//       </View>

//       <FlatList
//         data={logs}
//         keyExtractor={(_, idx) => idx.toString()}
//         contentContainerStyle={styles.list}
//         renderItem={({ item, index }) => {
//           const payload = item.type === 'success' ? item.response : item.error;
//           const payloadText = JSON.stringify(payload, null, 2);

//           const isExpanded = expandedSet.has(index);

//           return (
//             <View style={styles.logItem}>
//               <StyledText style={styles.timestamp}>
//                 {new Date(item.timestamp).toLocaleString()} [{item.type.toUpperCase()}]
//               </StyledText>
//               <StyledText style={styles.endpoint}>
//                 {item.method?.toUpperCase()} {item.url}
//               </StyledText>
//               <StyledText>Status: {item.status}</StyledText>

//               <Pressable onPress={() => copyPayload(payload)}>
//                 <StyledText
//                   style={styles.payload}
//                   numberOfLines={isExpanded ? undefined : 3}
//                 >
//                   {payloadText}
//                 </StyledText>
//               </Pressable>

//               {/* Show Read more / Read less if text overflows */}
//               {!isExpanded && payloadText.split('\n').length > 3 && (
//                 <TouchableOpacity onPress={() => toggleExpand(index)}>
//                   <StyledText style={styles.readMore}>Read more</StyledText>
//                 </TouchableOpacity>
//               )}
//               {isExpanded && (
//                 <TouchableOpacity onPress={() => toggleExpand(index)}>
//                   <StyledText style={styles.readMore}>Read less</StyledText>
//                 </TouchableOpacity>
//               )}
//             </View>
//           );
//         }}
//       />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.white, padding: 12 },
//   buttons: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
//   list: { paddingBottom: 20 },
//   logItem: {
//     marginBottom: 16,
//     borderBottomWidth: 1,
//     borderColor: Colors.gray2,
//     paddingBottom: 8,
//   },
//   timestamp: { fontSize: ms(12), fontWeight: '400', color: Colors.silver4 },
//   endpoint: {
//     fontSize: ms(13),
//     fontWeight: '500',
//     color: Colors.neutralBlack,
//     marginVertical: 4,
//   },
//   payload: {
//     fontSize: ms(11),
//     fontWeight: '400',
//     color: Colors.gray3,
//   },
//   readMore: {
//     marginTop: 4,
//     fontSize: ms(11),
//     fontWeight: '500',
//     color: Colors.blue,
//   },
// });
