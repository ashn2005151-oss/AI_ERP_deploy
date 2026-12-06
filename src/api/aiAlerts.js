import axiosInstance from "../services/axiosInstance";

export const getAIDecisionAlerts = async () => {
  const response = await axiosInstance.get("/ai/decision-alerts/");
  return response.data;
};

export const executeAIDecision = async (data) => {
  const response = await axiosInstance.post("/ai/execute-decision/", data);
  return response.data;
};

export const getNotificationSettings = async () => {
  const response = await axiosInstance.get("/notifications/settings/");
  return response.data;
};

export const updateNotificationSettings = async (settings) => {
  const response = await axiosInstance.post("/notifications/settings/", settings);
  return response.data;
};

export const sendAlertNotification = async (alertData, notificationType, recipient) => {
  const response = await axiosInstance.post("/notifications/send/", {
    alert: alertData,
    type: notificationType,
    recipient: recipient
  });
  return response.data;
};

export const sendAssistantMessage = async (message) => {
  const response = await axiosInstance.post("/ai/chat/", { message });
  return response.data;
};