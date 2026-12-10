import axios, { AxiosError, AxiosResponse } from 'axios';
import { WEBURL } from '../utils/Constants';
import Config from 'react-native-config';
// import { logApiResponse } from '../utils/apiLogger';

export const axiosInstance = axios.create({
  baseURL: WEBURL, 
  timeout: (1000 * (60 * 3)), // 2 minutes timeout
  headers: {
    'Content-Type': 'application/json',
  },
});


// The URL settings button on the login screen is disabled, so a 'weburl' saved
// by an older build must not override WEBURL: the user has no way to change it.
export const changeBaseUrl = async () => {
  axiosInstance.defaults.baseURL = WEBURL;
};

export const setAxiosToken = (token:string) => {
    axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

export default axiosInstance;
