import { showAndroidToast } from "../utils/Constants";
import axiosInstance from "./Axios";

export const login = async (credentials: object) => {
  try {
    const response = await axiosInstance.post('/api/TokenAuth/Authenticate', credentials);
    return response?.data?.result;
  } catch (error: any) {
    throw ({ ...error, type: "Login" });
  }
};

export const getTransactionId = async (data: { lastVerifyCheck: boolean, citizenNumber: string }) => {
  try {
    const response = await axiosInstance.get(`/api/services/app/NadraQueues/GetTransanctionId?isLastVerification=${data?.lastVerifyCheck}&CitizenNumber=${data?.citizenNumber}`);
    return response?.data?.result;
  } catch (error: any) {
    const fallbackMessage = error?.response?.data?.result?.responseData?.responseStatus?.message
    if (fallbackMessage) {
      showAndroidToast(fallbackMessage);
    }
    else {
      throw (error);
    }
  }
};

export const getAreas = async () => {
  try {
    const response = await axiosInstance.get(`/api/services/app/Areas/GetAll?MaxResultCount=100`);
    return response?.data?.result;
  } catch (error: any) {
    const fallbackMessage = error?.response?.data?.result?.responseData?.responseStatus?.message
    if (fallbackMessage) {
      showAndroidToast(fallbackMessage);
    }
    else {
      throw (error);
    }
  }
};

export const lastVerificationByUser = async (citizenNumber?: string) => {
  try {
    const response = await axiosInstance.post(
      `/api/services/app/NadraQueues/LastVerificationByUser`,
      {}, 
      // {
      //   params: {
      //     CitizenNumberOptional: citizenNumber || '',
      //   },
      // }
    );

    return response?.data?.result;
  } catch (error: any) {
    const fallbackMessage = error?.response?.data?.result?.responseData?.responseStatus?.message
    if (fallbackMessage) {
      showAndroidToast(fallbackMessage);
    }
    else {
      throw (error);
    }
  }
};


export const VerifyFingerPrint = async (data: object) => {
  try {
    const response = await axiosInstance.post(
      "/api/services/app/NadraQueues/VerifyFingerPrint",
      data
    );

    return response?.data?.result;
  } catch (error: any) {
    const fallbackMessage = error?.response?.data?.result?.responseData?.responseStatus?.message
    if (fallbackMessage) {
      showAndroidToast(fallbackMessage);
    }
    else {
      throw (error);
    }
  }
};


export const LastVerification = async (data: object) => {
  try {
    const response = await axiosInstance.post('/api/services/app/NadraQueues/LastVerification', data);
    return response?.data?.result;
  } catch (error: any) {
    const fallbackMessage = error?.response?.data?.result?.responseData?.responseStatus?.message
    if (fallbackMessage) {
      showAndroidToast(fallbackMessage);
    }
    else {
      throw (error);
    }
  }
};

export const getActivePurposes = async () => {
  try {
    const response = await axiosInstance.get(`/api/services/app/UserVerifications/GetActivePurposes`);
    console.log('getActivePurposes', response?.data);
    return response?.data;
  } catch (error: any) {
    const fallbackMessage = error?.response?.data?.result?.responseData?.responseStatus?.message
    if (fallbackMessage) {
      showAndroidToast(fallbackMessage);
    }
    else {
      throw (error);
    }
  }
};

export const getActiveIdentityTypes = async () => {
  try {
    const response = await axiosInstance.get(`/api/services/app/UserVerifications/GetActiveIdentityTypes`);
    return response?.data;
  } catch (error: any) {
    const fallbackMessage = error?.response?.data?.result?.responseData?.responseStatus?.message
    if (fallbackMessage) {
      showAndroidToast(fallbackMessage);
    }
    else {
      throw (error);
    }
  }
};