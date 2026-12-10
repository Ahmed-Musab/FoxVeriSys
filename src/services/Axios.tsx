import axios, { AxiosError, AxiosResponse } from 'axios';
import { getData, getTokenSecure, WEBURL } from '../utils/Constants';
import Config from 'react-native-config';
// import { logApiResponse } from '../utils/apiLogger';

export const axiosInstance = axios.create({
  baseURL: WEBURL, 
  timeout: (1000 * (60 * 3)), // 2 minutes timeout
  headers: {
    'Content-Type': 'application/json',
  },
});


export const changeBaseUrl = async () => {
  try {
    const storedBaseUrl = await getData('weburl'); 
    const baseUrl = typeof storedBaseUrl === 'string' ? storedBaseUrl.trim() : '';
    const normalizedBaseUrl = baseUrl
      .replace(/\/swagger\/index\.html\/?$/i, '')
      .replace(/\/+$/, '');
    const isLegacyDefaultUrl = /^http:\/\/foxit\.cloudex\.pk:8041$/i.test(normalizedBaseUrl);
    axiosInstance.defaults.baseURL = isLegacyDefaultUrl || !normalizedBaseUrl
      ? WEBURL
      : normalizedBaseUrl;
  } catch (error) {
    console.error('Error initializing Axios instance:', error);
  }
};

export const setAxiosToken = (token:string) => {
    axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

export default axiosInstance;
