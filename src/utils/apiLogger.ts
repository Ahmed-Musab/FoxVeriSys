// import AsyncStorage from '@react-native-async-storage/async-storage';

// const LOG_KEY = 'API_LOGS';

// export type ApiLogEntry = {
//   timestamp: string;
//   type: 'success' | 'error';
//   url?: string;
//   method?: string;
//   data?: any;
//   status?: number | string;
//   response?: any;
//   error?: any;
// };

// export const logApiResponse = async (entry: Omit<ApiLogEntry, 'timestamp'>) => {
//   try {
//     const raw = await AsyncStorage.getItem(LOG_KEY);
//     const logs: ApiLogEntry[] = raw ? JSON.parse(raw) : [];
//     const newEntry: ApiLogEntry = {
//       timestamp: new Date().toISOString(),
//       ...entry,
//     };
//     logs.unshift(newEntry);
//     if (logs.length > 100) logs.pop();
//     await AsyncStorage.setItem(LOG_KEY, JSON.stringify(logs));
//   } catch (e) {
//     console.error('apiLogger error:', e);
//   }
// };

// export const getApiLogs = async (): Promise<ApiLogEntry[]> => {
//   const raw = await AsyncStorage.getItem(LOG_KEY);
//   return raw ? JSON.parse(raw) : [];
// };

// export const clearApiLogs = async (): Promise<void> => {
//   await AsyncStorage.removeItem(LOG_KEY);
// };
