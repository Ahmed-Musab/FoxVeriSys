import { useState } from "react";
import { showAndroidToast } from "../utils/Constants";
import { navigate, onLogout, resetAndNavigate } from "../navigations/NavigationService";
import { Alert, Linking } from "react-native";

export let fingerList = [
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
]

const MapFingerIndexes = (array) => {
  var fingerNames = array.map((index: number) => fingerList[index]?.label).join(", ")
  return fingerNames
}
const useApi = (apiFunction: Function) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const request = async (args?: any, isVerify?: object | any) => {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      // console.log(args)
      const result = await apiFunction(args);
      const code = result?.responseData?.responseStatus?.code;
      let message = result?.responseData?.responseStatus?.message || "Something went wrong.";

      // console.log("code", result);
      if (code && code !== 100) {
        const fingerIndexes = result?.responseData?.fingerIndex || [];
        if (Array.isArray(fingerIndexes) && fingerIndexes.length > 0 && (code === 122 || code === 121)) {
          message = `${message} Please try these fingers: ${MapFingerIndexes(fingerIndexes)}`;
        }

        if (message) showAndroidToast(message);
        setError(message);

        const verificationUrl = result?.responseData?.verificationUrl;
        if (typeof verificationUrl === "string" && verificationUrl.trim() !== "") {
          resetAndNavigate("webview", { url: verificationUrl });
          return;
        }
        return;
      }
      setData(result);
      return result;

    } catch (err: any) {
      if (err?.response?.data.unAuthorizedRequest) {
        onLogout();
        showAndroidToast('Auto Logout, Session Expired..!')
        return
      }
      let fallbackMessage = "Something went wrong.";

      if (typeof err?.response?.data?.result?.responseData?.responseStatus?.message === "string") {
        fallbackMessage = err.response.data.result.responseData.responseStatus.message;
      } else if (typeof err?.response?.data?.error === "string") {
        fallbackMessage = err.response.data.error;
      } else if (typeof err?.response?.data?.error?.details === "string") {
        fallbackMessage = err.response.data.error.details;
      } else if (typeof err?.response?.data?.error?.message === "string") {
        fallbackMessage = err.response.data.error.message;
      } else if (typeof err?.details === "string") {
        fallbackMessage = err.details;
      } else if (typeof err?.message === "string") {
        fallbackMessage = err.message === "Network Error" ? "Please check your internet connection and try again." : err.message;
      }
      if (fallbackMessage) {
        if (err?.type === "Login") {
          showAndroidToast(fallbackMessage)
          throw fallbackMessage;
        }
        else {
          showAndroidToast(fallbackMessage)
          return
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return { data, error, loading, request };
};
export default useApi;
