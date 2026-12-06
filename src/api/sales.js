import axiosInstance from "../services/axiosInstance";

export const getOrders = async () => {
  const response = await axiosInstance.get("/sales/orders/");
  return response.data;
};

export const createOrder = async (orderData) => {
  const response = await axiosInstance.post("/sales/orders/", orderData);
  return response.data;
};

export const deleteOrder = async (id) => {
  const response = await axiosInstance.delete(`/sales/orders/${id}/`);
  return response.data;
};

export const getSalesAnalytics = async () => {
  const response = await axiosInstance.get("/sales/analytics/");
  return response.data;
};

export const getSalesIntelligence = async () => {
  const response = await axiosInstance.get("/sales/intelligence/");
  return response.data;
};

export const getSalesTrend = async () => {
  const response = await axiosInstance.get("/sales/trend/");
  return response.data;
};

export const getProfitTrend = async () => {
  const response = await axiosInstance.get("/sales/profit/trend/");
  return response.data;
};

export const getProfitAnalytics = async () => {
  const response = await axiosInstance.get("/sales/profit/analytics/");
  return response.data;
};

export const getDemandForecast = async () => {
  const response = await axiosInstance.get("/sales/forecast/");
  return response.data;
};

export const getMLForecast = async () => {
  const response = await axiosInstance.get("/sales/ml-forecast/");
  return response.data;
};